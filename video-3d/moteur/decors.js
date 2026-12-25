// Décors réutilisables (rue, classe, porche, boutique), neige et ambiances lumineuses.
import * as T from 'three';
import { rnd, scene, cam, M, box, canvasTex, glow, pool, bricks, studs } from './moteur.js';

// ---------- sets
export const street = new T.Group(), school = new T.Group(), porch = new T.Group(), shop = new T.Group();
scene.add(street, school, porch, shop);
export const snowM = M('#dfe8fb', { roughness: 1 });
export const winTex = canvasTex(64, 96, g => { g.fillStyle = '#2a2233'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#ffc768'; g.fillRect(6, 6, 52, 84); g.fillStyle = '#2a2233'; g.fillRect(29, 0, 6, 96); g.fillRect(0, 42, 64, 6); });
export const winLit = new T.MeshBasicMaterial({ map: winTex }), winOff = new T.MeshStandardMaterial({ map: winTex, color: '#39466b' });
export const cityWins = [];
export function house(w, h, d, col, lit) {
  const g = new T.Group(); const b = box(w, h, d, M('#ffffff', { map: bricks(col, '#6d6474', w / 1.6, h / 1.6) }), 0, h / 2, 0); g.add(b);
  for (let i = 0; i < 4; i++) g.add(box(w + .5 - i * 1.15, .5, d + .5 - i * 1.0, i % 2 ? M('#c9d6f2') : snowM, 0, h + .25 + i * .5, 0));
  for (let y = 1.5; y < h - 1; y += 1.9) for (let x = -w / 2 + .9; x < w / 2 - .5; x += 1.5) {
    const m = new T.Mesh(new T.PlaneGeometry(.75, 1.1), rnd() < lit ? winLit.clone() : winOff.clone()); m.position.set(x, y, d / 2 + .02); g.add(m); cityWins.push(m); g.add(box(.95, .1, .2, snowM, x, y - .6, d / 2 + .06));
  }
  return g;
}
{
  const gr = box(90, .2, 110, studs('#dfe8fb', 180, 220), 0, -.1, -30); gr.castShadow = false; street.add(gr);
  const road = box(5.6, .04, 110, studs('#8c96b4', 11.2, 220), 0, 0, -30); road.castShadow = false; street.add(road);
  const cols = ['#a4523f', '#7a4a5c', '#b87a45', '#556a8c', '#8c4b38', '#6b5a7d'];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const h = 5 + rnd() * 3; const b = house(5.4, h, 4.5, cols[(i * 2 + (s > 0 ? 1 : 0)) % 6], .22); b.position.set(s * 8.4, 0, 8 - i * 6.1); b.rotation.y = -s * Math.PI / 2; street.add(b); }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const z = 5 - i * 7.2, m = M('#23283b'); street.add(box(.13, 3.6, .13, m, s * 3.5, 1.8, z), box(.7, .1, .1, m, s * 3.25, 3.6, z), box(.3, .35, .3, new T.MeshBasicMaterial({ color: '#ffdf9a' }), s * 2.95, 3.4, z), box(.42, .1, .42, snowM, s * 2.95, 3.62, z));
    const q = glow(1.9, .55); q.position.set(s * 2.95, 3.4, z); street.add(q); const p = pool(3.4); p.position.set(s * 2.95, .05, z); p.material.opacity = .22; street.add(p);
  }
  for (const [x, z] of [[-4.9, 2], [4.9, -9], [-4.9, -13], [4.9, -20], [-4.9, -27], [4.8, 6]]) { const g = new T.Group(); g.add(box(.25, .8, .25, '#4a3326', 0, .4)); for (let i = 0; i < 4; i++) { const w = 1.7 - i * .4; g.add(box(w, .5, w, M(i % 2 ? '#3d8a4e' : '#2f7343'), 0, .95 + i * .62), box(w + .04, .14, w + .04, snowM, 0, 1.25 + i * .62)); } g.position.set(x, 0, z); street.add(g); }
  // clock tower
  const tw = new T.Group(); tw.add(box(4, 15, 4, M('#fff', { map: bricks('#7d5a63', '#5d5266', 2.5, 9) }), 0, 7.5));
  const rf = new T.Mesh(new T.ConeGeometry(3.4, 4, 4), snowM); rf.rotation.y = Math.PI / 4; rf.position.y = 17; tw.add(rf);
  const f = new T.Mesh(new T.CircleGeometry(1.5, 32), new T.MeshBasicMaterial({ color: '#ffe3a6' })); f.position.set(0, 12.6, 2.03); tw.add(f, box(.12, 1.1, .05, '#222', 0, 13, 2.08)); const hh = box(.8, .12, .05, '#222', .35, 12.6, 2.08); tw.add(hh); const q = glow(6, .5); q.position.set(0, 12.6, 2.3); tw.add(q); tw.position.set(0, 0, -47); street.add(tw);
  // street clock + bench
  const m = M('#1f3a4a', { metalness: .3, roughness: .5 }); street.add(box(.2, 3.5, .2, m, 4.2, 1.75, -1.2), box(.5, .25, .5, m, 4.2, .12, -1.2));
  const cl = new T.Mesh(new T.CylinderGeometry(.62, .62, .28, 32), m); cl.rotation.z = Math.PI / 2; cl.position.set(4.2, 3.9, -1.2); street.add(cl);
  const face = new T.Mesh(new T.CircleGeometry(.52, 32), new T.MeshBasicMaterial({ map: canvasTex(256, 256, g => { g.fillStyle = '#fff3cf'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#222'; g.lineWidth = 9; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + 98 * Math.cos(a), 128 + 98 * Math.sin(a)); g.lineTo(128 + 112 * Math.cos(a), 128 + 112 * Math.sin(a)); g.stroke(); } g.lineWidth = 13; g.beginPath(); g.moveTo(128, 50); g.lineTo(128, 128); g.lineTo(82, 100); g.stroke(); }) })); face.rotation.y = -Math.PI / 2; face.position.set(4.05, 3.9, -1.2); street.add(face);
  const w = M('#7a4d30'); street.add(box(.6, .1, 2, w, 5.1, .62, 1.1), box(.1, .5, 2, w, 5.4, 1, 1.1), box(.5, .6, .1, m, 5.1, .3, .3), box(.5, .6, .1, m, 5.1, .3, 1.9), box(.6, .07, 2, snowM, 5.1, .7, 1.1));
}
// tableau('TITRE', ['LIGNE 1', 'LIGNE 2', 'LIGNE 3']) réécrit le tableau de la classe
export let tableau;
{ // classroom
  const fl = box(12, .1, 14, studs('#a87447', 24, 28), 0, -.05, 0); school.add(fl, box(12, 7, .2, M('#cda873'), 0, 3.5, -4.5), box(12, 1.6, .24, M('#7b5236'), 0, .8, -4.48));
  school.add(box(.2, 7, 14, M('#c39c69'), -5.5, 3.5, 0), box(.2, 7, 14, M('#c39c69'), 5.5, 3.5, 0));
  const taches = [...Array(30)].map(() => [rnd() * 900, rnd() * 700]);
  const bt = canvasTex(1024, 720, () => {}); tableau = (titre, lignes) => { const g = bt.image.getContext('2d'); g.fillStyle = '#1f4a3c'; g.fillRect(0, 0, 1024, 720); g.fillStyle = 'rgba(255,255,255,.04)'; for (const [x, y] of taches) g.fillRect(x, y, 220, 14); g.textAlign = 'center'; g.font = '800 104px Baloo'; g.fillStyle = '#ffd45e'; g.fillText(titre, 512, 160); g.fillStyle = '#f4f1e6'; g.font = '800 122px Baloo'; lignes.forEach((l, i) => g.fillText(l, 512, 330 + i * 135)); bt.needsUpdate = true; };
  tableau('RÈGLE N°1', ['NE PARTAGE', 'JAMAIS', 'TA FLAMME']);
  school.add(box(4.6, 3.3, .1, '#6a4227', 0, 3.35, -4.36)); const b = new T.Mesh(new T.PlaneGeometry(4.3, 3), M('#fff', { map: bt })); b.position.set(0, 3.35, -4.3); school.add(b);
  for (const x of [-1.7, 0, 1.7]) for (const z of [-.6, 1.7]) { school.add(box(1.25, .1, .7, M('#b57a48'), x, .82, z - .75)); for (const a of [-.5, .5]) school.add(box(.08, .8, .08, '#3b3f52', x + a, .4, z - .75)); }
}
{ // porch
  porch.add(box(14, 9, .3, M('#fff', { map: bricks('#a4664a', '#8a7a70', 6, 5) }), 0, 4.5, -1.2)); const g = box(16, .1, 14, studs('#dfe8fb', 32, 28), 0, -.05, 4); porch.add(g);
  porch.add(box(2, 3.3, .1, '#ece3d2', -.3, 1.65, -1.02), box(1.6, 3.05, .12, '#2f5d63', -.3, 1.52, -.98), box(.1, .1, .1, '#e8b64a', .3, 1.45, -.88), box(2.6, .14, 1.1, snowM, -.3, 3.55, -.6), box(2.2, .16, 1.2, '#7d7f92', -.3, .06, -.4));
  const w = new T.Mesh(new T.PlaneGeometry(1.3, 1.7), new T.MeshBasicMaterial({ map: winTex })); w.position.set(2.5, 2.3, -1.03); porch.add(w, box(1.6, .14, .35, snowM, 2.5, 1.4, -.95)); const q = glow(3.2, .4); q.position.set(2.5, 2.3, -.8); porch.add(q);
}
{ // match shop
  shop.add(box(14, 9, .3, M('#fff', { map: bricks('#5c4a6c', '#4c4058', 6, 5) }), 0, 4.5, -2)); shop.add(box(16, .1, 14, studs('#dfe8fb', 32, 28), 0, -.05, 4));
  const st = canvasTex(1024, 220, g => { g.fillStyle = '#7e1f27'; g.fillRect(0, 0, 1024, 220); g.strokeStyle = '#ffd45e'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 192); g.fillStyle = '#ffd45e'; g.font = '800 150px Baloo'; g.textAlign = 'center'; g.fillText('ALLUMETTES', 512, 163); });
  const s = new T.Mesh(new T.BoxGeometry(4.6, 1, .2), M('#fff', { map: st })); s.position.set(0, 3.95, -1.5); shop.add(s, box(4.8, .14, .5, snowM, 0, 4.5, -1.5));
  shop.add(box(4.4, .95, .8, M('#6d4329'), 0, .48, .1), box(4.6, .1, 1, M('#8f5c38'), 0, .98, .1));
  const bx = canvasTex(128, 80, g => { g.fillStyle = '#d23b32'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(64, 40, 16, 26, 0, 0, 7); g.fill(); });
  for (let i = 0; i < 15; i++) { const r = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : 3, col = i - [0, 5, 9, 12][r]; for (const sd of [-1, 1]) { const b = box(.34, .2, .24, M('#fff', { map: bx }), sd * (1.0 + col * .36 + r * .18 - .1), 1.14 + r * .21, .2); if (col * .36 + r * .18 < 1.3) shop.add(b); } }
  const q = glow(5, .35); q.position.set(0, 3, -1); shop.add(q);
}
// snow
export const NS = 1500, sp = new Float32Array(NS * 3), sb = [...Array(NS)].map(() => [rnd() * 24 - 12, rnd() * 12, rnd() * 24 - 12, .7 + rnd() * .9, rnd() * 7]);
export const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
export const snow = new T.Points(sg, new T.PointsMaterial({ color: '#fff', size: .13, transparent: true, opacity: .85, map: canvasTex(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }), depthWrite: false })); snow.frustumCulled = false; scene.add(snow);
export function updSnow(t) { sb.forEach((b, i) => { sp[i * 3] = b[0] + Math.sin(t * .8 + b[4]) * .4; sp[i * 3 + 1] = ((b[1] - t * b[3]) % 12 + 12) % 12; sp[i * 3 + 2] = b[2]; }); sg.attributes.position.needsUpdate = true; snow.position.set(cam.position.x, 0, cam.position.z); }

export const hemi = new T.HemisphereLight('#8ea6e8', '#46507a', 1.3), dir = new T.DirectionalLight('#b9c9ff', 1.5); dir.castShadow = true; dir.shadow.mapSize.set(1536, 1536); dir.shadow.bias = -.0006; dir.shadow.normalBias = .03;
Object.assign(dir.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(hemi, dir, dir.target);
scene.fog = new T.Fog('#2b3663', 10, 50); scene.background = new T.Color('#2b3663');
export function setLight(kind, tgt = [0, 0, 0]) {
  const o = { night: ['#8ea6e8', '#46507a', 1.35, '#b9c9ff', 1.5, '#2b3663'], cold: ['#93a3d0', '#4a5478', 1.75, '#b4c1e8', 1.9, '#2a3150'], warm: ['#ffe2b0', '#8a5a36', 1.7, '#ffd9a0', 2.2, '#c39c69'], jour: ['#dcecff', '#aab6d0', 1.9, '#fff0cf', 2.5, '#8fc3ee'], vide: ['#b58cff', '#4a2560', 1.5, '#ff9aa8', 1.7, '#351745'], boutique: ['#c08a96', '#4a2433', 1.35, '#ffbe90', 1.35, '#241220'], noir: ['#5263a6', '#1c2346', .8, '#7083c8', .8, '#0f1430'], hope: ['#a79be0', '#6a4f6c', 1.5, '#ffd0a8', 1.6, '#3f3a6b'] }[kind];
  hemi.color.set(o[0]); hemi.groundColor.set(o[1]); hemi.intensity = o[2]; dir.color.set(o[3]); dir.intensity = o[4]; scene.fog.color.set(o[5]); scene.background.set(o[5]);
  dir.target.position.set(...tgt); dir.position.set(tgt[0] - 5, 13, tgt[2] + 8);
}
