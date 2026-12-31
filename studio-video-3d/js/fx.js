import * as THREE from 'three';
import { hash, clamp, box, mat, lerp } from './rig.js';

// Tous les effets sont des fonctions du temps : l'export image par image donne exactement l'aperçu.
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c1 = new THREE.Color(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
const basic = (o = {}) => new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, fog: false, ...o });

// enveloppe de flammes : ventrue en bas, languettes pointues qui s'éteignent en haut
function flamme() {
  const g = new THREE.CylinderGeometry(1, 1, 1, 28, 10, true).translate(0, .5, 0), P = g.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getZ(i), P.getX(i)), l = Math.abs(Math.sin(a * 3.5)), r = .62 + Math.sin(Math.min(1, y * 1.5 + .12) * Math.PI * .8) * .42 - y * .25, w = 1 + (l - .5) * .3 * y; P.setXYZ(i, Math.cos(a) * r * w, y * (.55 + .45 * (1 - l)), Math.sin(a) * r * w); const v = (1 - y) ** 1.3 * Math.min(1, y * 6 + .35); C.fill(v, i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
export function makeFx(scene) {
  const root = new THREE.Group(); scene.add(root);
  const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.userData.soft = true; x.frustumCulled = false; root.add(x); return x; };
  const cloud = (n, m, soft = true) => { const x = new THREE.InstancedMesh(box(1, 1, 1, 0), m.std || m, n); if (m.std) x.userData.m = m; x.userData.soft = soft; x.frustumCulled = false; for (let i = 0; i < n; i++) x.setColorAt(i, c1.set('#fff')); root.add(x); return x; };
  const add = THREE.AdditiveBlending;
  const F = {
    root,
    glow: cloud(420, basic({ blending: add, opacity: .85 })),
    dust: cloud(60, basic({ opacity: .55 })),
    solid: cloud(120, mat('#8a7664', { flat: 1 }), false),
    leaf: cloud(160, basic({ opacity: 1, side: THREE.DoubleSide })),
    ring: [0, 1].map(() => mesh(new THREE.RingGeometry(.82, 1, 56), basic({ blending: add, side: THREE.DoubleSide }))),
    dome: mesh(new THREE.SphereGeometry(1, 20, 10, 0, 6.283, 0, 1.571), basic({ blending: add, side: THREE.DoubleSide })),
    beam: [0, 1].map(() => mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(Math.PI / 2), basic({ blending: add, side: THREE.DoubleSide }))),
    aura: [0, 1].map(() => [0, 1].map(() => mesh(flamme(), basic({ blending: add, side: THREE.DoubleSide, vertexColors: true })))),
  };
  const N = 16, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  const ix = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
  F.trail = [0, 1].map(() => mesh(g.clone(), basic({ blending: add, side: THREE.DoubleSide, vertexColors: true }))); F.N = N;
  F.light = new THREE.PointLight('#fff', 0, 40, 1.6); scene.add(F.light);
  return F;
}
class Pool {
  constructor(m) { this.m = m; this.i = 0; }
  put(x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) { if (this.i >= this.m.instanceMatrix.count) return; this.m.setMatrixAt(this.i, m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz))); this.m.setColorAt(this.i++, c1.set(color)); }
  seg(a, b, w, color) { d.subVectors(b, a); const L = d.length() || .001; this.m.setMatrixAt(this.i, m4.compose(p.addVectors(a, b).multiplyScalar(.5), q.setFromUnitVectors(up, d.divideScalar(L)), s.set(w, w, L * 1.06))); this.m.setColorAt(this.i++, c1.set(color)); }
  end() { this.m.count = this.i; this.m.visible = this.i > 0; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
const bolt = (pool, a, b, seed, w, color, amp = 1.6) => { const n = 9; let last = a.clone(); for (let i = 1; i <= n && pool.i < 415; i++) { const u = i / n, k = i === n ? 0 : amp; const nx = new THREE.Vector3(lerp(a.x, b.x, u) + (hash(seed + i * 3) - .5) * 2 * k, lerp(a.y, b.y, u) + (hash(seed + i * 5) - .5) * k, lerp(a.z, b.z, u) + (hash(seed + i * 7) - .5) * 2 * k); pool.seg(last, nx, w * (1.2 - u * .5), color); last = nx; } };

// x : { fx:Set, t, ti (instant d'impact), D, hit:Vector3, cast:[A,B], pos:[Vector3 bassin], hand, target, sol }
export function updateFx(F, x) {
  const { fx, t, ti, hit } = x, dt = t - ti, has = n => fx.has(n), G = new Pool(F.glow), Du = new Pool(F.dust), So = new Pool(F.solid), Le = new Pool(F.leaf);
  const col = x.cast.map(c => c.aura), hot = col[x.att] || '#ffb347'; let L = 0;
  // auras
  [0, 1].forEach(i => {
    const on = x.on[i] && has(i ? 'auraB' : 'auraA'), P = x.pos[i], k = x.cast[i].taille;
    F.aura[i].forEach((m, n) => { m.visible = on; if (on) { const f = 1 + Math.sin(t * 17 + n * 2) * .07 + hash(Math.floor(t * 14) + n) * .1; m.position.set(P.x, P.y - 2.6 * k, P.z); m.scale.set((2.6 + n * .9) * k * f, (9.5 - n * 2) * k * f, (2.6 + n * .9) * k * f); m.rotation.y = t * (n ? -3 : 2.2); m.material.color.set(col[i]); m.material.opacity = n ? .2 : .24; } });
    if (on) for (let h = 0; h < 46; h++) { const u = (t * (.7 + hash(h) * .9) + hash(h + 9)) % 1, a = hash(h + 3) * 6.28 + t, r = (1.3 + hash(h + 5) * 1.6) * k; G.put(P.x + Math.sin(a) * r, P.y - 2.4 + u * 8 * k, P.z + Math.cos(a) * r, .12, .7 * (1 - u) + .1, .12, h % 4 ? col[i] : '#ffffff'); }
  });
  // foudre
  const tick = Math.floor(t * 14);
  if (has('foudre')) {
    if (dt > -.06 && dt < .5) for (let b = 0; b < 4; b++) { const a = hash(tick + b * 9) * 6.28; bolt(G, new THREE.Vector3(hit.x + Math.sin(a) * 9, 34, hit.z + Math.cos(a) * 9), new THREE.Vector3(hit.x, .2, hit.z), tick * 31 + b * 77, b ? .16 : .42, b ? '#7fc8ff' : '#ffffff', 2.4); }
    const w = x.att >= 0 ? x.att : 0;
    if (x.on[w]) for (let b = 0; b < 3; b++) { if (hash(tick * 3 + b) < .4) continue; const P = x.pos[w], a = hash(tick + b * 17) * 6.28; bolt(G, new THREE.Vector3(P.x, P.y + hash(tick + b) * 3, P.z), new THREE.Vector3(P.x + Math.sin(a) * 5, .1, P.z + Math.cos(a) * 5), tick * 13 + b * 7, .09, '#a8dcff', .8); }
    L = Math.max(L, dt > -.06 && dt < .5 ? 130 * hash(tick) + 40 : 0);
  }
  // onde de choc
  const W = has('onde') && dt > 0 && dt < 1.1, u = clamp(dt / 1.1), o3 = 1 - (1 - u) ** 3;
  F.ring.forEach((m, i) => { m.visible = W; if (W) { m.position.set(hit.x, i ? hit.y : .15, hit.z); m.rotation.set(-Math.PI / 2 + (i ? .5 : 0), 0, 0); m.scale.setScalar(o3 * (i ? 11 : 24) + .1); m.material.color.set(i ? '#fff' : hot); m.material.opacity = (1 - u) * .85; } });
  F.dome.visible = W; if (W) { F.dome.position.set(hit.x, 0, hit.z); F.dome.scale.setScalar(o3 * 13 + .1); F.dome.material.color.set(hot); F.dome.material.opacity = (1 - u) ** 2 * .2; L = Math.max(L, (1 - u) * 110); }
  // étincelles
  if (has('etincelles') && dt > -.01 && dt < .7) for (let i = 0; i < 90; i++) { const a = hash(i) * 6.28, b = (hash(i + 40) - .3) * 2.2, v = (8 + hash(i + 80) * 24) * (1 - Math.exp(-dt * 4)) / 3; const A = new THREE.Vector3(hit.x + Math.sin(a) * v, hit.y + b * v * .7 - 9 * dt * dt, hit.z + Math.cos(a) * v), k = clamp(1 - dt / .7); G.seg(A, new THREE.Vector3(hit.x + Math.sin(a) * v * .8, hit.y + b * v * .56 - 9 * dt * dt * .8, hit.z + Math.cos(a) * v * .8), .13 * k + .01, i % 3 ? '#ffc04a' : '#ffffff'); }
  // débris et poussière
  if (has('debris') && dt > 0) for (let i = 0; i < 90; i++) { const a = hash(i + 200) * 6.28, v = 4 + hash(i + 210) * 13, vy = 7 + hash(i + 220) * 15, y = vy * dt - 15 * dt * dt, T = Math.min(dt, vy / 15), z = .14 + hash(i + 230) ** 3 * .95; So.put(hit.x + Math.sin(a) * (1.6 + v * T), Math.max(z * .4, y), hit.z + Math.cos(a) * (1.6 + v * T), z, z * .8, z * 1.1, x.sol, T * 7 * hash(i), a, T * 5); }
  if (has('poussiere')) {
    if (dt > 0 && dt < 1.8) for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28 + hash(i), k = clamp(dt / 1.8), r = 2 + (1 - (1 - k) ** 3) * (7 + hash(i + 5) * 5); Du.put(hit.x + Math.sin(a) * r, .6 + k * 2.6 * hash(i + 3), hit.z + Math.cos(a) * r, ...Array(3).fill((1.2 + hash(i) * 2.2) * Math.sin(Math.min(1, k * 6) * 1.57) * (1 - k)), x.solClair, i, a, k); }
    x.run.forEach((r, n) => { if (r) for (let i = 0; i < 12; i++) { const k = (t * 1.8 + i / 12) % 1, P = x.pos[n], z = .3 + k * 1.5; Du.put(P.x - (n ? -1 : 1) * (1 + k * 6), .3 + k * 1.4, P.z + (hash(i) - .5) * 2.6, z * (1 - k * .8), z * (1 - k * .8), z * (1 - k * .8), x.solClair, i, k * 3, 0); } });
  }
  // rayon d'énergie
  const B = has('rayon') && x.hand && dt > -.12, kb = clamp((dt + .12) / .16);
  F.beam.forEach((m, i) => { m.visible = !!B; if (B) { d.subVectors(x.target, x.hand); const len = d.length() * kb, w = (i ? .55 : 1.15) * (1 + Math.sin(t * 40 + i) * .12); m.position.copy(x.hand).addScaledVector(d, kb / 2); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.set(w, w, len); m.material.color.set(i ? '#fff' : hot); m.material.opacity = i ? .95 : .5; } });
  if (B) { for (let i = 0; i < 50; i++) { const a = hash(i) * 6.28, k = (t * 2.4 + hash(i + 8)) % 1; G.put(x.target.x + Math.sin(a) * k * 5, x.target.y + Math.cos(a) * k * 5, x.target.z + (hash(i + 3) - .5) * k * 7, .35 * (1 - k), .35 * (1 - k), .35 * (1 - k), i % 2 ? hot : '#fff'); } L = Math.max(L, 100); }
  // particules d'ambiance
  const amb = (n, f) => { for (let i = 0; i < n; i++) f(i, hash(i * 1.7) * 44 - 22, hash(i * 2.9) * 44 - 22); };
  if (has('braises')) amb(90, (i, X, Z) => { const k = (t * .16 + hash(i)) % 1; G.put(X + Math.sin(t + i) * 1.4, k * 15, Z, .11, .11, .11, i % 3 ? '#ff7a2a' : '#ffd27a', t, i, 0); });
  if (has('petales')) amb(110, (i, X, Z) => { const k = (t * .11 + hash(i)) % 1; Le.put(X + Math.sin(t * 1.3 + i) * 2 + t, 15 - k * 15, Z + Math.cos(t + i), .32, .02, .22, i % 3 ? '#f7a8bd' : '#fff0f2', t * 2 + i, i, t + i); });
  if (has('pluie')) amb(160, (i, X, Z) => { const k = (t * 1.7 + hash(i)) % 1; Le.put(X + k * 3, 20 - k * 20, Z, .035, 1.5, .035, '#cfe2f2', 0, 0, .15); });
  F.light.position.set(hit.x, Math.max(2, hit.y), hit.z); F.light.color.set(hot); F.light.intensity = L;
  G.end(); Du.end(); So.end(); Le.end();
}
export function setTrail(F, n, pts, color) {
  const m = F.trail[n]; m.visible = !!pts; if (!pts) return;
  const P = m.geometry.attributes.position, C = m.geometry.attributes.color; c1.set(color);
  pts.forEach(([a, b], i) => { P.setXYZ(i * 2, a.x, a.y, a.z); P.setXYZ(i * 2 + 1, b.x, b.y, b.z); const k = (1 - i / (F.N - 1)) ** 1.4; C.setXYZ(i * 2, lerp(c1.r, 1, .6) * k, lerp(c1.g, 1, .6) * k, lerp(c1.b, 1, .6) * k); C.setXYZ(i * 2 + 1, c1.r * k * .45, c1.g * k * .45, c1.b * k * .45); });
  P.needsUpdate = C.needsUpdate = true;
}
