import * as THREE from 'three';
import { add, box, mat, hash } from './rig.js';
import { AMBIANCES } from './data.js';

const canvasTex = (draw, rep) => {
  const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
// plots Roblox au sol
const plots = rep => canvasTex(g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.arc(66, 68, 36, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 63, 34, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
}, rep);
const dalles = rep => canvasTex(g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); g.strokeRect(0, 0, 128, 128);
}, rep);
let T; const tex = () => T ||= { sol: plots(34), petit: plots(20), dalles: dalles(9) };

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
function inst(g, geo, color, list, o = {}) {
  const mm = mat(color, o), im = new THREE.InstancedMesh(geo, mm.std, list.length);
  im.userData.m = mm; im.castShadow = o.shadow !== false; im.receiveShadow = true;
  list.forEach((l, i) => { im.setMatrixAt(i, m4.compose(p.set(...l.p), q.setFromEuler(e.set(...(l.r || [0, 0, 0]))), s.set(...(l.s || [1, 1, 1])))); if (l.c) im.setColorAt(i, col.set(l.c)); });
  im.frustumCulled = false; g.add(im); return im;
}
const U = () => box(1, 1, 1, 0), cylG = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
function disc(g, r, color, map, y = 0, h = 2) { const m = add(g, cylG(r, r, h, 72), color, [0, y - h / 2, 0], [0, 0, 0], { map, noInk: 1 }); m.castShadow = false; return m; }
function colonnes(g, n, r, h, w, color, from = 0) {
  const fut = [], cap = [];
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r; fut.push({ p: [x, from + h / 2, z], s: [1, h, 1] }); for (const y of [from + .4, from + h - .3]) cap.push({ p: [x, y, z], r: [0, a, 0], s: [w * 2.7, .8, w * 2.7] }); }
  inst(g, cylG(w * .9, w, 1, 10), color, fut); inst(g, U(), color, cap);
}
function nuages(g, n, r0, r1, y0, y1, color, sc = 1) {
  const l = []; for (let i = 0; i < n; i++) { const a = hash(i) * 6.283, r = r0 + hash(i + 50) * (r1 - r0), y = y0 + hash(i + 90) * (y1 - y0); for (let k = 0; k < 4; k++) l.push({ p: [Math.sin(a) * r + (hash(i * 9 + k) - .5) * 14 * sc, y + (hash(i * 5 + k) - .5) * 3 * sc, Math.cos(a) * r + (hash(i * 3 + k) - .5) * 10 * sc], s: [(8 + hash(i + k) * 9) * sc, (2.5 + hash(k + i * 2) * 2.5) * sc, (6 + hash(i * 7 + k) * 6) * sc] }); }
  inst(g, box(1, 1, 1, .15), color, l, { shadow: false });
}
function rochers(g, n, r0, r1, color, max = 5) { const l = []; for (let i = 0; i < n; i++) { const a = hash(i * 3.3) * 6.283, r = r0 + hash(i + 7) * (r1 - r0), h = 1 + hash(i + 21) * max; l.push({ p: [Math.sin(a) * r, h * .25, Math.cos(a) * r], r: [hash(i) - .5, hash(i + 1) * 3, hash(i + 2) - .5], s: [h, h * 1.2, h * .9] }); } inst(g, box(1, 1, 1, .08), color, l); }

export function buildWorld(id) {
  const g = new THREE.Group(), anim = []; g.userData.anim = anim;
  if (id === 'colisee') {
    disc(g, 34, '#d9b98a', tex().sol);
    const pts = []; let r = 34, y = 0; pts.push([r, y]); y = 5; pts.push([r, y]);
    for (let i = 0; i < 7; i++) { r += 3.2; pts.push([r, y]); y += 2.1; pts.push([r, y]); } pts.push([r + 6, y]);
    const st = add(g, new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), 72), '#b9a184', [0, 0, 0], [0, 0, 0], { double: 1, noInk: 1, flat: 1 }); st.castShadow = false;
    colonnes(g, 36, r + 3, 12, .9, '#e3d6bd', y);
    add(g, new THREE.TorusGeometry(r + 3, 1.1, 4, 72), '#e3d6bd', [0, y + 12.4, 0], [90, 0, 0], { noInk: 1 });
    const ban = [], pal = ['#a51d17', '#d8a73a', '#1f4a8a', '#e9e2d2', '#33302f', '#7a3f9a', '#2f7a55'], corps = [], tetes = [];
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; ban.push({ p: [Math.sin(a) * 33.8, 2.9, Math.cos(a) * 33.8], r: [0, a, 0], s: [2.2, 3.6, .15], c: i % 2 ? '#a51d17' : '#e6b23c' }); }
    inst(g, U(), '#ffffff', ban);
    for (let i = 0; i < 7; i++) { const R = 35.6 + i * 3.2, n = Math.floor(R * 1.75); for (let k = 0; k < n; k++) { if (hash(i * 97 + k) < .16) continue; const a = (k + hash(k * 3 + i) * .5) / n * 6.283, x = Math.sin(a) * R, z = Math.cos(a) * R, Y = 5 + i * 2.1; corps.push({ p: [x, Y + .85, z], r: [0, a, 0], s: [1.15, 1.6, .7], c: pal[Math.floor(hash(k * 7 + i) * 7)], k: hash(k + i * 31) }); tetes.push({ p: [x, Y + 2, z], r: [0, a, 0], s: [.75, .75, .75], c: ['#e0a982', '#8a5a3c', '#f0c9a8'][k % 3], k: hash(k + i * 31) }); } }
    const A = inst(g, U(), '#ffffff', corps, { shadow: false }), B = inst(g, U(), '#fefefe', tetes, { shadow: false });
    anim.push(t => { for (const [im, L] of [[A, corps], [B, tetes]]) { L.forEach((l, i) => im.setMatrixAt(i, m4.compose(p.set(l.p[0], l.p[1] + Math.max(0, Math.sin(t * (5 + l.k * 4) + l.k * 40)) * .55, l.p[2]), q.setFromEuler(e.set(...l.r)), s.set(...l.s)))); im.instanceMatrix.needsUpdate = true; } });
    nuages(g, 12, 110, 170, 45, 80, '#ffffff', 1.4);
  }
  if (id === 'temple') {
    disc(g, 30, '#f1ece0', tex().dalles); disc(g, 32.5, '#d8c9a4', null, -.6, 2.4); disc(g, 35, '#efe9da', null, -1.6, 3);
    colonnes(g, 16, 28, 19, 1.25, '#fbf8f0'); add(g, new THREE.TorusGeometry(28, 1.5, 4, 64), '#d6ad4e', [0, 19.8, 0], [90, 0, 0], { noInk: 1 });
    add(g, new THREE.TorusGeometry(9, .35, 4, 48), '#d6ad4e', [0, .02, 0], [90, 0, 0], { noInk: 1 });
    nuages(g, 46, 40, 150, -16, -7, '#ffffff', 1.9); nuages(g, 12, 100, 170, 35, 75, '#ffffff', 1.5);
    for (const [x, z, k] of [[-80, -90, 1.4], [70, -120, 1.8], [110, 40, 1.2]]) { const f = new THREE.Group(); f.position.set(x, 8 * k, z); f.scale.setScalar(k); g.add(f); disc(f, 12, '#f1ece0', null, 0, 3); add(f, new THREE.ConeGeometry(9, 15, 6), '#a89d8c', [0, -10, 0], [180, 0, 0], { noInk: 1 }); colonnes(f, 8, 9, 10, .7, '#fbf8f0'); add(f, new THREE.ConeGeometry(12, 5, 8), '#d6ad4e', [0, 13, 0], [0, 0, 0], { noInk: 1 }); }
  }
  if (id === 'ruines') {
    disc(g, 90, '#6b4a3c', tex().sol);
    const col = [], ep = [], garde = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + hash(i), r = 21 + hash(i + 4) * 22, h = 4 + hash(i + 8) * 12, c = hash(i + 2) > .72; col.push({ p: [Math.sin(a) * r, c ? .9 : h / 2, Math.cos(a) * r], r: c ? [1.57, 0, hash(i) * 3] : [(hash(i) - .5) * .25, 0, (hash(i + 6) - .5) * .25], s: [1, h, 1] }); }
    inst(g, cylG(1, 1.15, 1, 9), '#9c8878', col);
    for (let i = 0; i < 34; i++) { const a = hash(i + 60) * 6.283, r = 15 + hash(i + 70) * 26, x = Math.sin(a) * r, z = Math.cos(a) * r, rr = [(hash(i) - .5) * .5, hash(i + 3) * 3, (hash(i + 9) - .5) * .5]; ep.push({ p: [x, 1.4, z], r: rr, s: [.3, 3.2, .1] }); garde.push({ p: [x, 2.5, z], r: rr, s: [1, .18, .2] }); }
    inst(g, U(), '#b9c2cc', ep); inst(g, U(), '#6b4a22', garde); rochers(g, 40, 18, 60, '#5b4238', 4);
    const fl = []; for (let i = 0; i < 60; i++) { const f = i % 10, a = f * 2.4, r = 20 + hash(f) * 14; fl.push({ p: [Math.sin(a) * r + (hash(i) - .5) * 1.6, 0, Math.cos(a) * r + (hash(i + 5) - .5) * 1.6], k: hash(i + 11), c: i % 3 ? '#ff7a1f' : '#ffd23f' }); }
    const F = inst(g, U(), '#ffffff', fl.map(f => ({ ...f })), { shadow: false, glow: .001 }); F.userData.m.std.emissive.set('#ff5a10'); F.userData.m.std.emissiveIntensity = .8;
    anim.push(t => { fl.forEach((f, i) => { const u = (t * (.6 + f.k * .6) + f.k) % 1; F.setMatrixAt(i, m4.compose(p.set(f.p[0], u * 4, f.p[2]), q.setFromEuler(e.set(u * 3, f.k * 6, u * 2)), s.setScalar(1.3 * (1 - u)))); }); F.instanceMatrix.needsUpdate = true; });
  }
  if (id === 'ocean') {
    disc(g, 26, '#8d99a3', tex().dalles); disc(g, 28, '#66737e', null, -1, 4); rochers(g, 34, 36, 90, '#3f4a55', 13); colonnes(g, 10, 24.5, 9, .9, '#a7b3bd');
    const geo = new THREE.PlaneGeometry(320, 320, 70, 70); geo.rotateX(-Math.PI / 2);
    const sea = add(g, geo, '#1d6f9c', [0, -3, 0], [0, 0, 0], { noInk: 1, flat: 1 }), P = geo.attributes.position; sea.castShadow = false;
    anim.push(t => { for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, Math.sin(x * .13 + t * 1.6) * 1.1 + Math.sin(z * .17 - t * 1.2 + x * .05) * 1.2); } P.needsUpdate = true; geo.computeVertexNormals(); });
    nuages(g, 14, 100, 170, 42, 75, '#c4d0da', 1.8);
  }
  if (id === 'arbre') {
    disc(g, 90, '#eef4f8', tex().sol); rochers(g, 24, 24, 55, '#8fa3b3', 5);
    const tr = [], fe = [], cr = []; for (let i = 0; i < 26; i++) tr.push({ p: [(hash(i) - .5) * 7, i * 2.4, -52 + (hash(i + 3) - .5) * 6], r: [0, i * .5, 0], s: [20 - i * .38, 3.4, 18 - i * .34] });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; for (let k = 0; k < 7; k++) { tr.push({ p: [Math.sin(a) * (7 + k * 6.5), 46 + k * 3 - k * k * .35, -52 + Math.cos(a) * (7 + k * 6.5)], r: [0, a, 0], s: [4.6 - k * .5, 4.2 - k * .5, 8] }); for (let n = 0; n < 5; n++) fe.push({ p: [Math.sin(a) * (7 + k * 6.5) + (hash(i * 40 + k * 5 + n) - .5) * 16, 47 + k * 2.4 + (hash(n + k * 9 + i) - .5) * 12, -52 + Math.cos(a) * (7 + k * 6.5) + (hash(n * 3 + k + i * 8) - .5) * 16], r: [n, k, i], s: [5, 3.6, 5], c: ['#4fd1b0', '#8be8c8', '#e8c65a'][(n + k) % 3] }); } }
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .42; tr.push({ p: [Math.sin(a) * 15, 1.5, -52 + Math.cos(a) * 14], r: [.25, a, 0], s: [4, 5, 13] }); }
    inst(g, box(1, 1, 1, .06), '#5a4334', tr); inst(g, box(1, 1, 1, .1), '#ffffff', fe, { shadow: false });
    for (let i = 0; i < 30; i++) { const a = hash(i + 33) * 6.283, r = 20 + hash(i + 44) * 24, h = 2 + hash(i) * 6; cr.push({ p: [Math.sin(a) * r, h / 2 - .4, Math.cos(a) * r], r: [(hash(i + 1) - .5) * .7, a, (hash(i + 2) - .5) * .7], s: [1, h, 1] }); }
    inst(g, cylG(.05, .8, 1, 5), '#9fe3f5', cr, { glow: .25 });
  }
  return g;
}

export function makeSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float h;uniform vec3 a;uniform vec3 b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.62,h)),1.);\n#include <colorspace_fragment>\n}',
  }));
  sky.userData.sky = true; return sky;
}
export function applyAmbiance(id, S) {
  const a = AMBIANCES[id]; S.sky.material.uniforms.a.value.set(a.top); S.sky.material.uniforms.b.value.set(a.bot);
  S.sun.color.set(a.sun); S.sun.intensity = a.si; S.hemi.color.set(a.bot).lerp(new THREE.Color('#fff'), .5); S.hemi.groundColor.set(a.top).lerp(new THREE.Color('#8a7a6a'), .6); S.hemi.intensity = a.hemi * 1.4;
  S.rim.color.set(a.bot); S.scene.fog = new THREE.Fog(a.fog, 70, 230);
}
