// Moteur : rendu, matières, lanternes et avatars en blocs.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const W = 720, H = 1280;
export const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
export const scene = new T.Scene();
export const cam = new T.PerspectiveCamera(42, W / H, 0.1, 120);
export const out = document.createElement('canvas'); out.width = W; out.height = H;
export const cx = out.getContext('2d'); document.body.append(out);

// ---------- helpers
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (x, a, b) => ease((x - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .55, ...o });
export function box(w, h, d, m, x = 0, y = 0, z = 0, r = 0) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 4, r) : new T.BoxGeometry(w, h, d);
  const b = new T.Mesh(g, m.isMaterial ? m : M(m)); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b;
}
export function canvasTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const glowTex = canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,225,150,1)'); r.addColorStop(.2, 'rgba(255,170,70,.5)'); r.addColorStop(.55, 'rgba(255,120,30,.12)'); r.addColorStop(1, 'rgba(255,100,20,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
export function glow(s, op = 1) {
  const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false }));
  m.scale.setScalar(s); return m;
}
export function pool(s) {
  const m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .4, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .03; return m;
}
export const bricks = (base, mortar, rx, ry) => {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      const k = .85 + rnd() * .3; const q = new T.Color(base).multiplyScalar(k);
      g.fillStyle = '#' + q.getHexString(); g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
    }
  }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
};

export const studs = (col, rx, ry) => { const t = canvasTex(128, 128, g => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(20,30,80,.22)'; g.beginPath(); g.arc(68, 70, 37, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(64, 64, 36, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 33, 2.6, 5.2); g.stroke(); g.strokeStyle = 'rgba(20,30,80,.16)'; g.lineWidth = 2; g.strokeRect(0, 0, 128, 128); }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 16; return M('#fff', { map: t, roughness: .55 }); };
// ---------- lanterns
export const lanterns = [];
export function makeLantern(frame = '#3a3f55') {
  const g = new T.Group(), f = M(frame, { roughness: .5, metalness: .4 });
  g.add(box(.34, .06, .34, f, 0, -.42), box(.34, .06, .34, f, 0, -.02), box(.2, .08, .2, f, 0, .05));
  for (const x of [-.14, .14]) for (const z of [-.14, .14]) g.add(box(.035, .36, .035, f, x, -.22, z));
  const ring = new T.Mesh(new T.TorusGeometry(.09, .018, 6, 14), f); ring.position.y = .16; g.add(ring);
  const door = new T.Group(); door.position.set(-.14, -.22, .16);
  door.add(new T.Mesh(new T.PlaneGeometry(.26, .34), new T.MeshStandardMaterial({ color: '#cfe3ff', transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false })));
  door.children[0].position.x = .14; g.add(door);
  const wick = box(.03, .08, .03, '#222', 0, -.36); g.add(wick);
  const flame = new T.Mesh(new T.SphereGeometry(.07, 12, 10), new T.MeshBasicMaterial({ color: '#fff0b8', toneMapped: false }));
  flame.position.y = -.24; g.add(flame);
  const halo = glow(1.7); halo.position.y = -.24; g.add(halo);
  const o = { g, flame, halo, door, lit: 1, ph: rnd() * 9, prio: 0 };
  lanterns.push(o); return o;
}
// réglages remis à zéro à chaque image : PK = force des lanternes, shopLit = lampe de la boutique,
// lights = lumières libres [{ p: [x, y, z], c: '#couleur', i: force }] (5 au plus), shake = secousse, flash = voile [couleur, opacité]
export const S = { PK: 1, shopLit: false, lights: [], shake: 0, flash: null, neige: true };
export const resetS = () => Object.assign(S, { PK: 1, shopLit: false, lights: [], shake: 0, flash: null, neige: true });
export const PL = [...Array(5)].map(() => { const l = new T.PointLight('#ffa94d', 0, 9, 1.6); scene.add(l); return l; });
export const isShown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
export const v3 = new T.Vector3();
export function updateLanterns(t) {
  const act = [];
  for (const L of lanterns) {
    if (!isShown(L.g)) continue;
    const fl = 1 + .08 * Math.sin(t * 11 + L.ph) + .05 * Math.sin(t * 23 + L.ph * 3);
    const k = L.lit * fl; L.flame.visible = L.halo.visible = L.lit > .01;
    L.flame.scale.set(.8 * k + .01, 1.5 * k + .01, .8 * k + .01); L.halo.scale.setScalar(1.7 * k + .01); L.halo.material.opacity = clamp(.85 * L.lit);
    if (L.lit > .01) { L.flame.getWorldPosition(v3); act.push([L.prio * 100 - v3.distanceTo(cam.position), v3.clone(), k]); }
  }
  act.sort((a, b) => b[0] - a[0]);
  PL.forEach((l, i) => { const a = act[i]; if (a) { l.position.copy(a[1]); l.intensity = 7 * a[2] * S.PK; } else l.intensity = 0; l.color.set('#ffa94d'); l.distance = 9; });
  S.lights.forEach((q, i) => { const l = PL[i]; l.position.set(...q.p); l.color.set(q.c); l.intensity = q.i; l.distance = q.d || 14; });
}

// ---------- characters (toy figures, own design)
export const chars = [];
export function drawFace(g, e) {
  g.clearRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = '#1d1a26'; g.lineCap = 'round'; g.lineWidth = 9;
  const L = 80, Rr = 176, y = 118, by = 74;
  const brow = { normal: [0, 0], sad: [14, -10], angry: [-12, 14], up: [-10, -10], none: null }[e.brow || 'normal'];
  if (brow) { g.beginPath(); g.moveTo(L - 22, by + brow[0]); g.lineTo(L + 20, by + brow[1]); g.moveTo(Rr + 22, by + brow[0]); g.lineTo(Rr - 20, by + brow[1]); g.stroke(); }
  for (const x of [L, Rr]) {
    if (e.eyes === 'closed') { g.beginPath(); g.arc(x, y - 6, 17, .2, Math.PI - .2); g.stroke(); }
    else if (e.eyes === 'happy') { g.beginPath(); g.arc(x, y + 8, 17, Math.PI + .2, -.2); g.stroke(); }
    else {
      const wide = e.eyes === 'wide'; const lx = (e.lx || 0) * 6, ly = (e.ly || 0) * 7;
      if (wide) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 27, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); g.lineWidth = 9; g.fillStyle = '#1d1a26'; }
      g.beginPath(); g.ellipse(x + lx, y + ly, wide ? 14 : 13, wide ? 15 : 20, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + lx + 5, y + ly - 7, 5, 0, 7); g.fill(); g.fillStyle = '#1d1a26';
    }
  }
  g.fillStyle = '#1d1a26'; g.beginPath();
  const m = e.mouth || 'line';
  if (m === 'line') { g.moveTo(110, 184); g.lineTo(146, 184); }
  if (m === 'frown') g.arc(128, 204, 24, Math.PI + .5, -.5);
  if (m === 'smile') g.arc(128, 164, 32, .4, Math.PI - .4);
  if (m === 'wavy') { g.moveTo(96, 186); for (let i = 1; i <= 6; i++) g.lineTo(96 + i * 11, 186 + (i % 2 ? -9 : 5)); }
  if (m === 'o') { g.ellipse(128, 186, 11, 14, 0, 0, 7); g.fill(); }
  g.stroke();
}
// ---- blocky avatar: torso 2x2x1, limbs 1x2x1, cylinder head, printed clothes
export const U = .42;
export const shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
export function shirtTex(kind, col, acc, part) { // part: torso front / torso back / arm
  return canvasTex(256, 256, g => {
    g.fillStyle = col; g.fillRect(0, 0, 256, 256);
    if (kind === 'stripe') { g.fillStyle = '#f4efe4'; for (let y = 22; y < 256; y += 58) g.fillRect(0, y, 256, 29); }
    if (kind === 'plaid') { g.fillStyle = shade(col, .55); for (let i = 0; i < 256; i += 64) { g.globalAlpha = .6; g.fillRect(i, 0, 26, 256); g.fillRect(0, i, 256, 26); } g.globalAlpha = .7; g.fillStyle = acc; for (let i = 44; i < 256; i += 64) { g.fillRect(i, 0, 5, 256); g.fillRect(0, i, 256, 5); } g.globalAlpha = 1; }
    if (kind === 'pierre') for (let i = 0; i < 26; i++) { g.fillStyle = shade(col, .72 + (i * 37 % 10) / 16); g.fillRect((i * 97) % 240, (i * 61) % 240, 26 + (i * 13) % 46, 20 + (i * 29) % 34); }
    if (kind === 'pierre' && part !== 'arm') { g.strokeStyle = '#59e0ff'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 10); g.lineTo(96, 74); g.lineTo(80, 130); g.lineTo(140, 176); g.lineTo(126, 240); g.moveTo(96, 74); g.lineTo(170, 60); g.lineTo(220, 96); g.moveTo(140, 176); g.lineTo(214, 200); g.stroke(); }
    if (part === 'front') {
      if (kind === 'hoodie') { g.strokeStyle = shade(col, .55); g.lineWidth = 6; g.beginPath(); g.moveTo(62, 236); g.lineTo(82, 158); g.lineTo(174, 158); g.lineTo(194, 236); g.closePath(); g.stroke(); g.fillStyle = shade(col, .7); g.beginPath(); g.ellipse(128, 0, 78, 34, 0, 0, 7); g.fill(); g.strokeStyle = '#f5f2ea'; g.lineWidth = 7; for (const x of [104, 152]) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, 102); g.stroke(); } }
      if (kind === 'jacket') { g.fillStyle = '#eef0f2'; g.fillRect(100, 0, 56, 256); g.fillStyle = shade(col, .6); g.fillRect(92, 0, 9, 256); g.fillRect(155, 0, 9, 256); g.fillRect(24, 160, 50, 8); g.fillRect(182, 160, 50, 8); }
      if (kind === 'suit') { g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(76, 0); g.lineTo(180, 0); g.lineTo(128, 130); g.fill(); g.fillStyle = acc; g.beginPath(); g.moveTo(118, 0); g.lineTo(138, 0); g.lineTo(146, 82); g.lineTo(128, 108); g.lineTo(110, 82); g.fill(); g.beginPath(); for (const y of [160, 206]) { g.moveTo(140, y); g.arc(128, y, 9, 0, 7); } g.fill(); }
      if (kind === 'stripe') { g.fillStyle = acc; g.beginPath(); g.moveTo(84, 0); g.lineTo(172, 0); g.lineTo(128, 44); g.fill(); }
    }
    if (part === 'arm') { g.fillStyle = shade(col, .7); g.fillRect(0, 238, 256, 18); }
    g.fillStyle = 'rgba(0,0,0,.14)'; if (part !== 'arm') g.fillRect(0, 238, 256, 18);
  });
}
export const dome = new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
export const headGeo = (() => { const p = [], r = .35, h = .62, b = .1; p.push(new T.Vector2(0, 0)); for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push(new T.Vector2(r - b + b * Math.cos(a), b + b * Math.sin(a))); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push(new T.Vector2(r - b + b * Math.cos(a), h - b + b * Math.sin(a))); } p.push(new T.Vector2(0, h)); return new T.LatheGeometry(p, 40); })();
export function makeChar(o) {
  const c = { root: new T.Group(), face: {}, key: '', parts: [] }, uG = { value: 0 };
  const mm = (col, map) => { const m = new T.MeshStandardMaterial({ color: map ? '#fff' : col, map: map || null, roughness: .5 }); m.onBeforeCompile = s => { s.uniforms.uG = uG; s.fragmentShader = 'uniform float uG;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float lm = dot(diffuseColor.rgb, vec3(.33)) * .7 + .08; diffuseColor.rgb = mix(diffuseColor.rgb, lm * vec3(.92, .97, 1.1), uG);'); }; m.customProgramCacheKey = () => 'grey'; return m; };
  const kind = o.kind || 'hoodie', acc = o.acc || '#c8433a', skin = mm(o.skin || '#f0c29a'), pants = mm(o.pants || '#2b3350'), hair = mm(o.hair || '#4a2c1c'), shoe = mm(o.shoe || '#2a2430'), ac = mm(acc);
  const fr = mm('', shirtTex(kind, o.top, acc, 'front')), bk = mm('', shirtTex(kind, o.top, acc, 'back')), am = mm('', shirtTex(kind, o.top, acc, 'arm')), tp = mm(o.top);
  const mb = (w, h, d, mats, y) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mats); b.position.y = y; b.castShadow = b.receiveShadow = true; return b; };
  const leg = x => { const p = new T.Group(); p.position.set(x, U * 2, 0); p.add(mb(U - .008, U * 1.6, U - .008, pants, -U * .8), mb(U - .004, U * .4, U - .004, shoe, -U * 1.8)); return p; };
  c.legL = leg(-U / 2); c.legR = leg(U / 2);
  c.body = new T.Group(); c.body.position.y = U * 2;
  c.torso = mb(U * 2, U * 2, U, [bk, bk, tp, tp, fr, bk], U); c.body.add(c.torso);
  const arm = x => { const p = new T.Group(); p.position.set(x, U * 1.55, 0); p.add(mb(U - .006, U * 1.4, U - .006, [am, am, tp, tp, am, am], -U * .25), mb(U - .006, U * .6, U - .006, skin, -U * 1.25)); return p; };
  c.armL = arm(-U * 1.5); c.armR = arm(U * 1.5); c.body.add(c.armL, c.armR);
  c.head = new T.Group(); c.head.position.y = U * 2; c.body.add(c.head);
  const hd = new T.Mesh(headGeo, skin); hd.castShadow = hd.receiveShadow = true; c.head.add(hd);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; c.fg = cv.getContext('2d'); c.ft = new T.CanvasTexture(cv); c.ft.colorSpace = T.SRGBColorSpace;
  const fp = new T.Mesh(new T.CylinderGeometry(.354, .354, .56, 24, 1, true, -.82, 1.64), new T.MeshStandardMaterial({ map: c.ft, transparent: true, roughness: 1 })); fp.position.y = .285; c.head.add(fp);
  const hs = o.style || 'short', bean = o.hat === 'beanie';
  const strand = (a, y, len, w = .17, r = .385, tilt = 0) => { const b = new T.Mesh(new T.CylinderGeometry(w * .72, w * .3, len, 4, 1), hair); b.rotation.order = 'YXZ'; b.rotation.y = a; b.geometry = b.geometry.clone().rotateY(Math.PI / 4); b.geometry.scale(1, 1, .55); b.rotation.x = -.06; b.rotation.z = tilt; b.position.set(Math.sin(a) * r, y - len / 2, Math.cos(a) * r); b.castShadow = true; c.head.add(b); };
  if (hs !== 'bald') {
    if (!bean) { const cap = new T.Mesh(dome, hair); cap.scale.set(.435, .33, .435); cap.position.y = .53; cap.castShadow = true; c.head.add(cap); }
    for (let i = 0; i < 6; i++) strand(-.78 + i * .312, bean ? .56 : .63, [.24, .17, .21, .16, .22, .25][i], bean ? .15 : .19, bean ? .355 : .37, (i % 2 ? .16 : -.16));
    const L = { short: .46, long: 1.05, pig: .46, bun: .42 }[hs]; for (let i = 0; i < 11; i++) { const a = 1.0 + i * (Math.PI * 2 - 2) / 10; strand(a, bean ? .56 : .63, L + (i % 2) * .07, bean ? .2 : .24, bean ? .35 : .375); }
  }
  if (hs === 'long') for (const s of [-1, 1]) strand(s * .92, .62, .95, .16, .41);
  if (hs === 'pig') for (const s of [-1, 1]) { const k = mb(.12, .12, .12, ac, .5); k.position.x = s * .44; c.head.add(k); for (const d of [-.09, .06]) { const b = new T.Mesh(new T.CylinderGeometry(.15, .04, .58, 4), hair); b.position.set(s * (.55 + d * .3), .27, d); b.rotation.z = s * .22; b.castShadow = true; c.head.add(b); } }
  if (hs === 'bun') { const b = mb(.3, .26, .3, hair, .82); b.rotation.y = .4; c.head.add(b); }
  if (bean) { const k = new T.Mesh(dome, ac); k.scale.set(.425, .36, .425); k.position.y = .58; k.castShadow = true; const rim = new T.Mesh(new T.CylinderGeometry(.455, .455, .15, 32), ac); rim.position.y = .585; rim.castShadow = true; c.head.add(k, rim, mb(.17, .17, .17, mm('#f5efe2'), .98)); }
  if (o.hat === 'top') { const h = mm('#241f33'); const a = new T.Mesh(new T.CylinderGeometry(.6, .6, .06, 32), h), b = new T.Mesh(new T.CylinderGeometry(.37, .37, .56, 32), h), d = new T.Mesh(new T.CylinderGeometry(.38, .38, .11, 32), ac); a.position.y = .68; b.position.y = .97; d.position.y = .77; a.castShadow = b.castShadow = true; c.head.add(a, b, d); }
  if (o.glasses) for (const s of [-1, 1]) { const r = new T.Mesh(new T.TorusGeometry(.1, .016, 6, 20), M('#222')); r.position.set(s * .115, .31, .365); r.rotation.y = s * .3; c.head.add(r); }
  if (o.mous) for (const s of [-1, 1]) { const r = mb(.16, .065, .05, hair, .185); r.position.set(s * .075, .185, .365); r.rotation.set(0, s * .22, -s * .3); c.head.add(r); }
  c.root.add(c.legL, c.legR, c.body); c.root.scale.setScalar(o.s || 1);
  if (o.lantern !== false) { c.L = makeLantern(o.frame); c.L.g.position.set(0, -.78, .02); c.armR.add(c.L.g); }
  c.grey = k => { uG.value = k; };
  c.opacity = k => { c.faded = k < 1; c.root.traverse(q => { if (!q.material || q.isSprite || q === c.L?.door.children[0]) return; for (const m of [].concat(q.material)) { m.transparent = k < 1 || q === fp; m.opacity = k; } }); };
  // classic break-apart: every block drops and tumbles (s = seconds since the break)
  c.breakUp = s => { const fall = (g, vx, vz, y0, floor, sp) => { g.position.x += vx * Math.min(s, .7); g.position.z += vz * Math.min(s, .7); g.position.y += Math.max(floor - y0, 1.6 * s - 7 * s * s); const r = Math.min(s, .62); g.rotation.x += sp * r * 2.2; g.rotation.z += sp * r * 1.4 * Math.sign(vx || 1); };
    fall(c.head, .25, .9, 1.68, .02, 1.1); fall(c.armL, -1.5, .5, 1.49, .25, 1.4); fall(c.armR, 1.4, .2, 1.49, .3, .9); fall(c.legL, -.7, -.4, .84, .24, -1.5); fall(c.legR, .8, .5, .84, .24, 1.3); fall(c.torso, .1, -.3, 1.26, .24, .75); };
  c.setFace = (f, t) => {
    const e = { ...f }; const b = (t + c.ph) % 2.9; if (b < .12 && e.eyes !== 'happy') e.eyes = 'closed';
    const key = JSON.stringify(e); if (key !== c.key) { c.key = key; drawFace(c.fg, e); c.ft.needsUpdate = true; }
  };
  c.ph = rnd() * 2.9; c.o = o;
  // pose reset; the lantern arm raised forward, lantern kept vertical
  const home = [[c.head, 0, U * 2, 0], [c.armL, -U * 1.5, U * 1.55, 0], [c.armR, U * 1.5, U * 1.55, 0], [c.legL, -U / 2, U * 2, 0], [c.legR, U / 2, U * 2, 0], [c.torso, 0, U, 0]];
  c.pose = (p = {}) => {
    for (const [g, x, y, z] of home) { g.position.set(x, y, z); g.rotation.set(0, 0, 0); }
    c.armL.rotation.set(-(p.al || 0), 0, -(p.alz ?? 0)); c.armR.rotation.set(-(p.ar || 0), 0, p.arz ?? 0);
    c.legL.rotation.x = p.ll || 0; c.legR.rotation.x = p.lr || 0; c.body.rotation.set(p.bx || 0, p.by || 0, 0); c.body.position.y = U * 2 + (p.dy || 0);
    c.head.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0);
    if (c.L) { c.L.g.rotation.set((p.ar || 0) - (p.bx || 0), 0, -(p.arz ?? 0) + (p.sw || 0)); }
  };
  c.walk = (t, sp = 7, ex = {}) => { const s = Math.sin(t * sp + c.ph * 3); c.pose({ ll: s * .8, lr: -s * .8, al: s * .8, ar: .6 + s * .12, dy: 0, sw: s * .12, ...ex }); };
  scene.add(c.root); c.root.visible = false; chars.push(c); return c;
}
export const at = (c, x, z, ry = 0, y = 0) => { c.root.position.set(x, y, z); c.root.rotation.y = ry; c.root.visible = true; };
export const look = (px, py, pz, tx, ty, tz, fov = 42) => { cam.position.set(px, py, pz); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(tx, ty, tz); };
export const sad = { brow: 'sad', mouth: 'frown' }, happy = { brow: 'up', eyes: 'happy', mouth: 'smile' };

// ---------- badges de rang flottants et outils lumineux
const RANGS = { E: '#aab4c8', D: '#5fd38a', C: '#4fa8ff', B: '#b36bff', A: '#ff6a4d', S: '#ffd13f', '?': '#59e0ff', '?r': '#ff3b3b' };
const rangTex = {};
const texRang = r => rangTex[r] ||= canvasTex(256, 256, g => {
  g.textAlign = 'center'; g.lineJoin = 'round'; g.shadowColor = RANGS[r]; g.shadowBlur = 26;
  g.font = '800 50px Baloo'; g.lineWidth = 12; g.strokeStyle = '#12101f'; g.strokeText('RANG', 128, 58); g.fillStyle = '#fff'; g.fillText('RANG', 128, 58);
  g.font = '800 190px Baloo'; g.lineWidth = 22; g.strokeText(r[0], 128, 216); g.fillStyle = RANGS[r]; g.fillText(r[0], 128, 216);
});
export const couleurRang = r => RANGS[r];
// c.badge.rang('S', taille, opacité) change la lettre affichée au-dessus du personnage
export function badge(c, r = 'E', y = 2.95) {
  const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); s.position.y = y; c.root.add(s);
  c.badge = { s, rang: (q, k = 1, o = 1) => { s.material.map = texRang(q); s.scale.setScalar(.95 * k); s.material.opacity = o; s.visible = o > .01; } }; c.badge.rang(r); return c;
}
// halo de couleur libre
const haloTex = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export function halo(col, taille, additif = true) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: col, transparent: true, depthWrite: false, fog: false, blending: additif ? T.AdditiveBlending : T.NormalBlending })); s.scale.setScalar(taille); return s;
}
