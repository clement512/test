import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ACTIONS, GARDE } from './actions.js';

const R = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = t => t * t * (3 - 2 * t);
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- matériaux : chaque couleur existe en version « bloc » et « animé »
const grad = new THREE.DataTexture(new Uint8Array([95, 95, 185, 255]), 4, 1, THREE.RedFormat);
grad.needsUpdate = true;
const mats = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) {
    const e = o.glow ? { emissive: color, emissiveIntensity: o.glow } : {};
    const x = { color, map: o.map || null, side: o.double ? THREE.DoubleSide : THREE.FrontSide, ...e };
    mats.set(key, {
      std: new THREE.MeshStandardMaterial({ ...x, roughness: o.metal ? .34 : .5, metalness: o.metal ? .12 : 0, flatShading: !!o.flat }),
      toon: new THREE.MeshToonMaterial({ ...x, gradientMap: grad }),
    });
  }
  return mats.get(key);
}
const inkMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  vertexShader: 'void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*(.022+.0022*min(-p.z,30.));gl_Position=projectionMatrix*p;}',
  fragmentShader: 'void main(){gl_FragColor=vec4(.03,.02,.03,1.);}',
});
const geos = new Map();
export function box(w, h, d, r = .09) {
  const key = [w, h, d, r].map(v => v.toFixed(3)).join();
  if (!geos.has(key)) geos.set(key, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d));
  return geos.get(key);
}
export function add(parent, geo, color, pos = [0, 0, 0], rot = [0, 0, 0], o = {}) {
  const m = mat(color, o), mesh = new THREE.Mesh(geo, m.std);
  mesh.userData.m = m;
  mesh.position.set(...pos); mesh.rotation.set(rot[0] * R, rot[1] * R, rot[2] * R);
  mesh.castShadow = mesh.receiveShadow = true;
  if (!o.noInk) { const ink = new THREE.Mesh(geo, inkMat); ink.userData.ink = true; ink.visible = false; mesh.add(ink); }
  parent.add(mesh);
  return mesh;
}
export function setMode(root, anime) {
  root.traverse(o => { if (o.userData.m) o.material = anime ? o.userData.m.toon : o.userData.m.std; if (o.userData.ink) o.visible = anime; });
}
const cone = (r, h, n = 5) => { const k = 'c' + r + h + n; if (!geos.has(k)) geos.set(k, new THREE.ConeGeometry(r, h, n)); return geos.get(k); };
const cyl = (r, r2, h, n = 14) => { const k = 'y' + [r, r2, h, n]; if (!geos.has(k)) geos.set(k, new THREE.CylinderGeometry(r, r2, h, n)); return geos.get(k); };

// ---------- visage dessiné, façon décalque Roblox
const faces = new Map();
function faceTex(expr, eye) {
  const key = expr + eye;
  if (faces.has(key)) return faces.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const big = expr === 'choc' ? 1.3 : expr === 'cri' ? 1.1 : expr === 'douleur' ? .5 : .85;
  for (const s of [-1, 1]) {
    const x = 128 + s * 50;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 112, 25, 24 * big, 0, 0, 7); g.fill();
    g.save(); g.clip();
    g.fillStyle = eye; g.beginPath(); g.arc(x - s * 3, 113, expr === 'choc' ? 9 : 16, 0, 7); g.fill();
    g.fillStyle = '#0b0b0d'; g.beginPath(); g.arc(x - s * 3, 113, expr === 'choc' ? 4 : 7.5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * 3 - 5, 107, 4, 0, 7); g.fill();
    g.restore();
    g.strokeStyle = '#0b0b0d'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, 112, 25, 24 * big, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    const t = { colere: 17, cri: 19, douleur: -10, choc: -12, sourire: 7, neutre: 5 }[expr];
    g.lineWidth = 11; g.beginPath(); g.moveTo(x - s * 28, 84 - 24 * big * .35 + t * .6); g.lineTo(x + s * 30, 84 - 24 * big * .35 - t * .7); g.stroke();
  }
  g.lineWidth = 7; g.beginPath();
  if (expr === 'cri' || expr === 'choc') {
    const h = expr === 'cri' ? 30 : 17;
    g.fillStyle = '#4a0d0d'; g.ellipse(128, 194, expr === 'cri' ? 36 : 15, h, 0, 0, 7); g.fill(); g.stroke();
    if (expr === 'cri') { g.fillStyle = '#fff'; g.fillRect(102, 171, 52, 10); g.fillRect(106, 207, 44, 8); }
  } else if (expr === 'sourire') { g.fillStyle = '#fff'; g.moveTo(88, 176); g.quadraticCurveTo(132, 222, 176, 168); g.quadraticCurveTo(130, 190, 88, 176); g.fill(); g.stroke(); }
  else if (expr === 'colere' || expr === 'douleur') { g.fillStyle = '#fff'; g.rect(98, 180, 60, 21); g.fill(); g.stroke(); g.lineWidth = 4; for (const x of [113, 128, 143]) { g.beginPath(); g.moveTo(x, 181); g.lineTo(x, 200); g.stroke(); } }
  else { g.moveTo(106, 190); g.lineTo(152, 188); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  faces.set(key, t); return t;
}

// ---------- personnage articulé (proportions R15)
export function buildRig(c) {
  const root = new THREE.Group(), j = {};
  const grp = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const k = { fine: .86, moyenne: 1, massive: 1.2 }[c.carrure] || 1, q = lerp(1, k, .75);
  const nu = c.tenue === 'nu', arm = c.tenue === 'armure', met = { metal: 1 };
  const torse = nu ? c.peau : arm ? c.metal : c.haut, manche = nu || c.tenue === 'toge' ? c.peau : c.haut;

  j.hp = grp(root, 0, 2.3, 0);
  add(j.hp, box(1.7 * k, .58, .98 * q), c.bas, [0, .08, 0]);
  add(j.hp, box(1.78 * k, .2, 1.06 * q, .04), c.metal, [0, .3, 0], [0, 0, 0], met);
  j.sp = grp(j.hp, 0, .35, 0);
  add(j.sp, box(2 * k, 1.55, 1.02 * q, .12), torse, [0, .78, 0], [0, 0, 0], arm ? met : {});
  const front = .51 * q;
  if (nu) {
    const s = '#' + new THREE.Color(c.peau).multiplyScalar(.82).getHexString();
    for (const x of [-1, 1]) add(j.sp, box(.84 * k, .56, .16, .07), c.peau, [x * .45 * k, 1.14, front + .02]);
    for (let i = 0; i < 3; i++) for (const x of [-1, 1]) add(j.sp, box(.38 * k, .24, .1, .05), i % 2 ? c.peau : s, [x * .22 * k, .68 - i * .27, front + .01]);
  } else if (arm) {
    add(j.sp, box(1.5 * k, .74, .2, .08), c.haut, [0, 1.06, front + .03]);
    add(j.sp, box(.36, .36, .14, .04), c.aura, [0, 1.08, front + .13], [0, 0, 45], { glow: .5 });
    for (let i = 0; i < 2; i++) add(j.sp, box(1.3 * k, .2, .12, .04), c.metal, [0, .5 - i * .27, front + .02], [0, 0, 0], met);
  } else if (c.tenue === 'toge') {
    add(j.sp, box(.62, 2, 1.16 * q, .05), c.metal, [.1, .8, 0], [0, 0, 38]);
  } else {
    for (const x of [-1, 1]) add(j.sp, box(.34, 1.5, .1, .04), c.tenue === 'kimono' ? c.bas : c.metal, [x * .32, .92, front + .02], [0, 0, x * -20]);
    if (c.tenue === 'kimono') { add(j.sp, box(2.06 * k, .34, 1.1 * q, .05), c.metal, [0, .16, 0]); add(j.sp, box(.62, 1.05, .12, .04), c.peau, [0, 1.22, front - .03]); }
  }
  // pans de tissu
  j.cloth = [];
  const pan = (p, w, h, x, y, z, col, ry = 0) => { const g = grp(p, x, y, z); g.rotation.y = ry * R; add(g, box(w, h, .09, .03), col, [0, -h / 2, 0]); j.cloth.push(g); g.userData.s = Math.sign(z || 1); };
  if (c.tenue === 'toge' || nu) { const h = nu ? .85 : 1.25, col = nu ? c.bas : c.haut; pan(j.hp, 1.5 * k, h, 0, .12, .56 * q, col); pan(j.hp, 1.5 * k, h, 0, .12, -.56 * q, col); }
  if (c.tenue === 'manteau') for (const x of [-1, 1]) { pan(j.hp, .85 * k, 1.75, x * .46 * k, .2, -.56 * q, c.haut); pan(j.hp, .5 * k, 1.6, x * .68 * k, .2, .56 * q, c.haut); }
  if (arm) for (const x of [-1, 0, 1]) pan(j.hp, .55 * k, .72, x * .58 * k, .14, .57 * q, x ? c.metal : c.haut);

  // tête
  j.hd = grp(j.sp, 0, 1.56, 0);
  add(j.hd, cyl(.3, .34, .3), c.peau, [0, .05, 0], [0, 0, 0], { noInk: 1 });
  add(j.hd, box(1.24, 1.24, 1.2, .3), c.peau, [0, .74, 0]);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
  face.position.set(0, .74, .612); face.userData.soft = true; j.hd.add(face);
  const H = (w, h, d, x, y, z, rx = 0, rz = 0) => add(j.hd, box(w, h, d, .12), c.cheveux, [x, y + .74, z], [rx, 0, rz]);
  const S = (r, h, x, y, z, rx, rz) => add(j.hd, cone(r, h), c.cheveux, [x, y + .74, z], [rx, 0, rz]);
  if (c.coiffe !== 'chauve') {
    H(1.36, .42, 1.34, 0, .52, -.02); H(1.36, .95, .34, 0, .1, -.56); H(.16, .7, .8, .65, .18, -.18); H(.16, .7, .8, -.65, .18, -.18);
    H(.42, .3, .2, -.36, .44, .6, 0, 12); H(.42, .24, .2, .1, .48, .62, 0, -8); H(.3, .34, .2, .5, .42, .58, 0, -14);
  }
  if (c.coiffe === 'longs') { H(1.3, 1.9, .3, 0, -.75, -.66, 6); H(.24, 1.5, .34, .68, -.45, -.3, 0, 4); H(.24, 1.5, .34, -.68, -.45, -.3, 0, -4); }
  if (c.coiffe === 'piques') for (const s of [[.32, 1.1, 0, .98, 0, -8, 0], [.3, 1, .42, .86, 0, 0, -34], [.3, 1, -.42, .86, 0, 0, 34], [.3, 1.1, 0, .82, -.5, -48, 0], [.28, .9, .5, .5, -.4, -40, -60], [.28, .9, -.5, .5, -.4, -40, 60], [.24, .8, .25, .8, .42, 38, -14], [.24, .8, -.25, .8, .42, 38, 14]]) S(...s);
  if (c.coiffe === 'chignon') { H(.46, .46, .46, 0, .92, -.3, 20); H(.24, .2, .24, 0, .74, -.24); H(.3, 1, .22, 0, -.2, -.74, 8); }
  if (c.coiffe === 'criniere') { for (let i = 0; i < 9; i++) { const a = (i - 4) * 26 * R; S(.34, 1.15, Math.sin(a) * .74, Math.cos(a) * .72 + .05, -.3, -24, -a / R); } H(1.7, 1.4, .5, 0, -.3, -.66, 8); }
  if (c.coiffe === 'tresse') for (let i = 0; i < 5; i++) H(.4 - i * .03, .42, .36, 0, -.2 - i * .4, -.78 - i * .03, 0, i % 2 ? 9 : -9);
  if (c.barbe) { H(1.0, .42, .26, 0, -.52, .52); H(.62, .5, .24, 0, -.84, .5); H(.17, .5, .3, .58, -.28, .42); H(.17, .5, .3, -.58, -.28, .42); }
  const M = (g, p, r, o) => add(j.hd, g, c.metal, [p[0], p[1] + .74, p[2]], r, { ...met, ...o });
  if (c.tete === 'couronne') { M(box(1.42, .2, 1.4, .04), [0, .56, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M(cone(.13, .46, 4), [Math.sin(a) * .62, .84, Math.cos(a) * .62]); } }
  if (c.tete === 'laurier') for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; M(box(.34, .13, .12, .04), [Math.sin(a) * .74, .4, Math.cos(a) * .74], [0, a / R, i % 2 ? 24 : -24]); }
  if (['ailes', 'crete', 'cornes'].includes(c.tete)) { M(box(1.44, .5, 1.42, .16), [0, .54, -.02]); M(box(1.44, .7, .3, .08), [0, .1, -.62]); for (const s of [-1, 1]) M(box(.16, .8, .5, .05), [s * .69, .05, .22]); M(box(.16, .42, .12, .04), [0, .28, .7]); }
  if (c.tete === 'ailes') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(j.hd, box(.09, 1.05 - i * .18, .26, .03), '#f7f7f4', [s * (.82 + i * .03), 1.5 - i * .17, -.08 - i * .24], [-22 - i * 14, 0, -s * 12]);
  if (c.tete === 'cornes') for (const s of [-1, 1]) { add(j.hd, cone(.22, .8, 7), '#e8dfc8', [s * .92, 1.34, 0], [0, 0, -s * 68]); add(j.hd, cone(.17, .8, 7), '#e8dfc8', [s * 1.24, 1.72, 0], [0, 0, -s * 8]); }
  if (c.tete === 'crete') for (let i = 0; i < 7; i++) { const a = (i - 1.6) * 24 * R; add(j.hd, box(.22, .55, .4, .05), c.capeC, [0, .74 + Math.cos(a) * 1.02, -Math.sin(a) * .95], [-a / R, 0, 0]); }
  if (c.tete === 'halo') { const h = grp(j.hd, 0, .85, -.8); add(h, new THREE.TorusGeometry(1.15, .07, 6, 32), c.metal, [0, 0, 0], [0, 0, 0], { glow: .8 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(h, cone(.12, .6, 4), c.metal, [Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0], [0, 0, -a / R], { glow: .8 }); } }
  if (c.tete === 'chacal') { const n = '#17151a'; add(j.hd, box(1.36, 1.0, 1.3, .2), n, [0, .98, -.05]); add(j.hd, box(.62, .42, .9, .1), n, [0, .78, .86]); for (const s of [-1, 1]) { add(j.hd, cone(.24, 1.1, 4), n, [s * .42, 1.95, -.1], [0, 45, -s * 6]); add(j.hd, box(.3, .1, .06, .02), c.yeux, [s * .34, 1.06, .62], [0, 0, s * 12], { glow: 1.4, noInk: 1 }); } add(j.hd, box(1.4, .16, 1.34, .04), c.metal, [0, .42, -.05], [0, 0, 0], met); }

  // membres
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const a = j['a' + n] = grp(j.sp, s * (1 * k + .42 * q), 1.32, 0);
    add(a, box(.82 * q, 1.08, .82 * q, .13), manche, [0, -.36, 0]);
    if (arm) { add(a, box(1.06 * q, .46, 1.06 * q, .14), c.metal, [s * .06, .1, 0], [0, 0, -s * 10], met); add(a, box(.9 * q, .2, .96 * q, .05), c.haut, [s * .06, -.2, 0], [0, 0, -s * 10]); }
    const f = j['f' + n] = grp(a, 0, -.86, 0);
    const large = c.tenue === 'kimono' || c.tenue === 'manteau';
    add(f, box((large ? .98 : .76) * q, large ? .72 : .92, (large ? .98 : .76) * q, .11), arm ? c.metal : manche, [0, large ? -.28 : -.42, 0], [0, 0, 0], arm ? met : {});
    if (large) add(f, box(.62 * q, .4, .62 * q), c.peau, [0, -.72, 0]);
    if (nu) add(f, box(.84 * q, .36, .84 * q, .06), c.metal, [0, -.52, 0], [0, 0, 0], met);
    const h = j['h' + n] = grp(f, 0, -1.02, 0);
    add(h, box(.68 * q, .4, .7 * q, .13), arm ? c.haut : c.peau);
    const l = j['l' + n] = grp(j.hp, s * .46 * k, -.12, 0);
    add(l, box((c.tenue === 'kimono' ? 1.02 : .86) * k, 1.12, .92 * q, .11), c.tenue === 'toge' ? c.peau : c.bas, [0, -.48, 0]);
    const kn = j['k' + n] = grp(l, 0, -1.02, 0);
    add(kn, box((c.tenue === 'kimono' ? 1.04 : .8) * k, .98, .86 * q, .11), arm ? c.metal : nu || c.tenue === 'toge' ? c.peau : c.bas, [0, -.44, 0], [0, 0, 0], arm ? met : {});
    if (nu) add(kn, box(.86 * k, .55, .92 * q, .06), c.metal, [0, -.5, 0], [0, 0, 0], met);
    add(kn, box(.82 * k, .3, 1.16 * q, .1), arm ? c.haut : '#2a201c', [0, -1.02, .14]);
    j['t' + n] = grp(kn, 0, -1.17, .6); j['e' + n] = grp(kn, 0, -1.17, -.4);
  }
  // cape en quatre segments
  j.cape = [];
  if (c.cape) { let p = grp(j.sp, 0, 1.5, -.62 * q); add(p, box(2.3 * k, .22, .3, .08), c.capeC); for (let i = 0; i < 4; i++) { add(p, box((2.0 + i * .22) * k, .86, .08, .03), c.capeC, [0, -.4, 0]); j.cape.push(p); p = grp(p, 0, -.8, 0); } }

  // armes, orientées vers +Z depuis la main droite
  const w = j.w = grp(j.hR, 0, 0, 0); let tip = .5, base = -.6;
  const W = (g, col, pos, rot, o) => add(w, g, col, pos, rot, o);
  const bois = '#4a2d1c', acier = '#dfe6ee';
  if (c.arme === 'epee' || c.arme === 'katana') {
    const kat = c.arme === 'katana'; tip = kat ? 4.3 : 4.1; base = .9;
    W(box(.2, .22, 1.1, .05), bois); W(kat ? cyl(.32, .32, .1) : box(1.15, .2, .2, .04), c.metal, [0, 0, .6], kat ? [90, 0, 0] : [0, 0, 0], met);
    if (kat) { W(box(.09, .26, 1.9, .02), acier, [0, 0, 1.6], [0, 0, 0], met); W(box(.09, .24, 1.9, .02), acier, [0, .13, 3.35], [-8, 0, 0], met); }
    else { W(box(.4, .12, 3.1, .03), acier, [0, 0, 2.2], [0, 0, 0], met); W(cone(.28, .6, 4), acier, [0, 0, 3.95], [90, 45, 0], met); W(box(.12, .15, 2.5, .02), c.aura, [0, 0, 2], [0, 0, 0], { glow: .6 }); }
  }
  if (['lance', 'bouclier', 'trident', 'faux'].includes(c.arme)) {
    const L = 6; tip = 5; base = 2.6; W(cyl(.1, .1, L, 8), c.arme === 'trident' ? c.metal : bois, [0, 0, 1.1], [90, 0, 0]);
    if (c.arme === 'trident') for (const x of [-1, 0, 1]) { W(cone(.15, x ? 1.1 : 1.5, 4), acier, [x * .46, 0, x ? 4.7 : 4.9], [90, 0, 0], met); if (x) W(box(.5, .16, .16, .04), c.metal, [x * .25, 0, 4.1], [0, 0, 0], met); }
    else if (c.arme === 'faux') { W(box(.1, 1.5, .42, .03), acier, [0, -.75, 4], [6, 0, 0], met); W(box(.09, 1.3, .3, .03), acier, [0, -1.95, 3.68], [24, 0, 0], met); W(cyl(.18, .18, .4, 8), c.metal, [0, 0, 4], [90, 0, 0], met); }
    else { W(cone(.27, 1.3, 4), acier, [0, 0, 4.7], [90, 0, 0], met); W(cyl(.16, .16, .3, 8), c.metal, [0, 0, 4], [90, 0, 0], met); }
  }
  if (c.arme === 'bouclier') { const s = grp(j.fL, .52, -.5, 0); add(s, cyl(1.25, 1.35, .16, 20), c.metal, [0, 0, 0], [0, 0, 90], met); add(s, cyl(.85, .85, .2, 20), c.capeC, [.03, 0, 0], [0, 0, 90]); add(s, cyl(.28, .36, .3, 12), c.metal, [.1, 0, 0], [0, 0, -90], met); }
  if (c.arme === 'marteau') { tip = 3.9; base = 2.2; W(cyl(.13, .13, 3.6, 8), bois, [0, 0, 1.1], [90, 0, 0]); W(box(1.25, 2.3, 1.25, .12), c.metal, [0, 0, 3.2], [0, 0, 0], met); for (const s of [-1, 1]) W(box(1.4, .3, 1.4, .06), c.haut, [0, s * .95, 3.2]); W(box(.5, .5, 1.32, .05), c.aura, [0, 0, 3.2], [0, 0, 45], { glow: 1 }); }
  if (c.arme === 'hache') { tip = 3.9; base = 2.2; W(cyl(.12, .12, 4, 8), bois, [0, 0, 1.3], [90, 0, 0]); for (const s of [-1, 1]) { W(box(.12, .8, 1, .03), acier, [0, s * .5, 2.9], [0, 0, 0], met); W(box(.1, .3, 1.6, .03), acier, [0, s * .95, 2.9], [0, 0, 0], met); } }
  if (c.arme === 'poings') for (const n of ['L', 'R']) add(j['h' + n], box(.74 * q, .26, .76 * q, .05), c.metal, [0, .1, 0], [0, 0, 0], met);
  root.scale.setScalar(c.taille);
  const reach = { poings: 2.7, epee: 4.6, katana: 4.8, lance: 5.6, bouclier: 5.6, marteau: 4.6, trident: 5.6, hache: 4.4, faux: 5 }[c.arme];
  return { root, j, face, tip, base, reach: reach * lerp(1, c.taille, .6), c };
}

// ---------- évaluation d'une action
const ease = { in: t => t * t * t, out: t => 1 - (1 - t) ** 3 };
export function evalAction(id, p, t) {
  const A = ACTIONS[id] || ACTIONS.garde, ks = A.k || [{ p: 0, pose: GARDE }];
  let i = 0; while (i < ks.length - 1 && p >= ks[i + 1].p) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
  let u = b === a ? 0 : clamp((p - a.p) / (b.p - a.p)); u = A.lin ? u : (ease[b.e] || smooth)(u);
  const o = {};
  for (const n in GARDE) o[n] = Array.isArray(GARDE[n]) ? GARDE[n].map((_, x) => lerp(a.pose[n][x], b.pose[n][x], u)) : lerp(a.pose[n], b.pose[n], u);
  if (A.cycle) {
    const run = A.cycle === 'course', s = Math.sin(t * (run ? 13 : 5.2)), c = Math.cos(t * (run ? 13 : 5.2)), m = run ? 56 : 27;
    o.lL = [-s * m - (run ? 14 : 0), 0, 3]; o.lR = [s * m - (run ? 14 : 0), 0, -3];
    o.kL = [Math.max(0, run ? 34 + c * -62 : -c * 40 + 6), 0, 0]; o.kR = [Math.max(0, run ? 34 + c * 62 : c * 40 + 6), 0, 0];
    o.aL = [s * m * .9 - (run ? 6 : 0), 0, 10]; o.fL = [run ? -88 : -18, 0, 0]; o.aR = [-s * m * (run ? .8 : .5) + (run ? 12 : 0), 0, -12]; o.fR = [run ? -70 : -18, 0, 0];
    o.sp = [o.sp[0], s * (run ? 12 : 5), 0]; if (run) o.y = Math.abs(c) * .35;
  }
  if (A.rafale && p > .14) {
    const f = t * 15, s = Math.sin(f), g = clamp((p - .14) / .08), l = clamp(s * 1.4, -1, 1) * .5 + .5;
    o.aL = [lerp(20, -94, l) * g, 0, lerp(16, -4, l)]; o.fL = [lerp(-125, -4, l), 0, 0];
    o.aR = [lerp(-94, 20, l) * g, 0, lerp(4, -16, l)]; o.fR = [lerp(-4, -125, l), 0, 0];
    o.sp = [18, lerp(26, -26, l), 0]; o.hd = [-6, lerp(-20, 20, l), 0]; o.w = 88;
  }
  if (id !== 'tombe' && !(id === 'projete' && p > .5)) { const b = Math.sin(t * 2.4); o.sp[0] += b * 1.4; o.aL[2] += b * 1.6; o.aR[2] -= b * 1.6; }
  if (A.shake && p > .15) for (const n of ['sp', 'hd', 'aL', 'aR']) o[n] = o[n].map((v, x) => v + (hash(Math.floor(t * 24) * 7 + x + n.charCodeAt(0)) - .5) * 4);
  return o;
}
const v = new THREE.Vector3();
export function applyPose(r, st, t, expr) {
  const { j, root } = r, o = st.pose;
  root.visible = st.on; if (!st.on) return;
  for (const n of ['hp', 'sp', 'hd', 'aL', 'fL', 'aR', 'fR', 'lL', 'kL', 'lR', 'kR']) j[n].rotation.set(o[n][0] * R, o[n][1] * R, o[n][2] * R);
  j.w.rotation.x = o.w * R;
  root.position.set(st.x, 0, st.z); root.rotation.y = st.ry; j.hp.position.y = 2.3;
  const wind = clamp(st.speed / 14), e = t * (3 + wind * 8);
  j.cape.forEach((g, i) => g.rotation.x = (i ? 3 + wind * 7 : 9 + wind * 52) * R + Math.sin(e - i * .9) * (.06 + wind * .07) + (i ? 0 : Math.max(0, -o.hp[0]) * .012));
  j.cloth.forEach((g, i) => g.rotation.x = (g.userData.s > 0 ? Math.min(0, Math.min(o.lL[0], o.lR[0]) * R * .75) : Math.max(0, Math.max(o.lL[0], o.lR[0]) * R * .75) + wind * .5) + Math.sin(e + i) * .05);
  root.updateMatrixWorld(true);
  let low = 1e9;
  for (const n of ['tL', 'eL', 'tR', 'eR']) low = Math.min(low, j[n].getWorldPosition(v).y);
  low = Math.min(low, j.hd.localToWorld(v.set(0, .74, -.6)).y, j.sp.localToWorld(v.set(0, .8, -.6)).y, j.hp.localToWorld(v.set(0, 0, -.55)).y);
  j.hp.position.y -= low / r.c.taille; root.position.y = st.y;
  root.updateMatrixWorld(true);
  const tex = faceTex(expr || 'neutre', r.c.yeux);
  if (r.face.material.map !== tex) { r.face.material.map = tex; r.face.material.needsUpdate = true; }
  r.face.visible = r.c.tete !== 'chacal';
}
