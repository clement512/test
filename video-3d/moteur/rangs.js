// Univers « Rangs » (épisodes 2 et suivants) : personnages, portail, aura, fenêtre de quête, débris.
import * as T from 'three';
import { scene, S, box, M, canvasTex, ease, clamp, makeChar, badge, couleurRang, halo } from './moteur.js';
import { street, setLight } from './decors.js';

export const BLEU = '#4fd8ff';
const D = Math.PI;

// ---------- personnages
export const N = o => makeChar({ lantern: false, ...o });
export const sacha = badge(N({ top: '#4a6a8f', pants: '#23283b', hair: '#1c1a26', acc: BLEU, skin: '#e2b08a', kind: 'hoodie' }));
export const nour = badge(N({ top: '#f07fa8', pants: '#5a3f7a', hair: '#3a2320', acc: '#ffd45e', skin: '#d9a074', kind: 'stripe', style: 'long', s: .74 }));
export const prof = badge(N({ top: '#6a4f9a', hair: '#d9d9e2', acc: '#8f2f3a', style: 'bun', kind: 'jacket', glasses: 1 }), 'B', 3.05);
const or = M('#ffc93a', { metalness: .55, roughness: .3 });
export const rois = [['#f4efe4', '#7a4a25', '#c8922a'], ['#7e1f3f', '#d8b060', '#ffd45e'], ['#2a3f8f', '#2b1b14', '#ffd45e']].map(([top, hair, acc]) => {
  const c = badge(N({ top, hair, acc, kind: 'suit', pants: '#2a2434' }), 'S', 3.2);
  const k = new T.Group(); k.position.y = .84; const tour = new T.Mesh(new T.CylinderGeometry(.34, .34, .13, 24), or); tour.castShadow = true; k.add(tour);
  for (let i = 0; i < 8; i++) { const a = i * D / 4, b = box(.11, .2, .07, or, Math.sin(a) * .31, .14, Math.cos(a) * .31); b.rotation.y = a; k.add(b); } c.head.add(k); return c;
});
export const tops = ['#3f6fb0', '#b0484f', '#4f8a4a', '#c78a3a', '#7a59a8', '#2f8f9c', '#b5607f', '#8a6a4a', '#5a78c0', '#a04f33'], hairs = ['#2b1b14', '#7a4a25', '#c99a4b', '#191722', '#9b3f22'], skins = ['#f0c29a', '#8d5a3b', '#c98d63', '#f6d4b5'], RG = 'DCBAECDBEC';
export const foule = tops.map((c, i) => badge(N({ top: c, hair: hairs[i % 5], skin: skins[i % 4], acc: tops[(i + 4) % 10], hat: i % 4 === 1 ? 'beanie' : 0, kind: ['plaid', 'hoodie', 'stripe', 'jacket'][i % 4], style: i % 4 === 2 ? 'long' : i % 5 === 3 ? 'pig' : 'short', s: .92 + (i % 3) * .07 }), RG[i], i % 4 === 1 ? 3.25 : 2.95));
export const eleves = [0, 1, 2, 3, 4, 5].map(i => badge(N({ top: tops[(i * 3 + 1) % 10], hair: hairs[(i + 2) % 5], skin: skins[(i + 1) % 4], acc: tops[i], kind: ['stripe', 'hoodie', 'plaid'][i % 3], style: ['short', 'long', 'short', 'bun', 'short', 'pig'][i], s: .72 }), 'DECEBE'[i]));
export const golem = N({ top: '#5d6478', pants: '#474d60', hair: '#3b4152', skin: '#6c7489', shoe: '#363b4a', kind: 'pierre', style: 'bald', s: 2.7 });
{ const r = c => M(c, { roughness: .95 }), yeux = new T.MeshBasicMaterial({ color: '#7ff0ff' });
  golem.head.add(box(.78, .2, .76, r('#4a5164'), 0, .6, 0), box(.2, .28, .2, r('#3f4556'), -.28, .78, 0), box(.24, .2, .24, r('#58607a'), .2, .75, -.1), box(.62, .1, .12, r('#3f4556'), 0, .44, .34));
  for (const s of [-1, 1]) { golem.head.add(box(.15, .07, .06, yeux, s * .15, .34, .345)); const h = halo(BLEU, .5); h.position.set(s * .15, .34, .42); golem.head.add(h); }
  golem.torso.add(box(.5, .34, .5, r('#4a5164'), -.46, .42, 0), box(.46, .4, .46, r('#58607a'), .48, .42, -.02), box(.3, .2, .16, r('#4a5164'), .1, -.2, .24));
  for (const a of [golem.armL, golem.armR]) a.add(box(.54, .46, .54, r('#4a5164'), 0, -.5, 0)); }
// pile de colis
export const colis = new T.Group(); sacha.body.add(colis);
const cartons = [['#c98b4e', .8, .36], ['#b0484f', .66, .3], ['#d9a86a', .72, .34], ['#5a78c0', .54, .28], ['#c98b4e', .6, .3]].map(([c, w, h]) => { const g = new T.Group(); g.add(box(w, h, .56, c), box(.09, h + .01, .57, '#f4e3b0'), box(w + .01, .07, .57, '#f4e3b0')); colis.add(g); g.h = h; return g; });
export function pile(t, chute = 0) {
  colis.visible = true; let y = .22; cartons.forEach((g, i) => { const w = .035 * i * Math.sin(t * 5 + i * .5); g.position.set(w * 1.6 + chute * (i + 1) * .32, Math.max(-.7 + i * .02, y + g.h / 2 - chute * chute * (2.2 + i * .75)), .62 + chute * .5 * (i % 2 + .4)); g.rotation.set(chute * i * .7, chute * i * .5, w * .8 - chute * (1 + i * .35)); y += g.h + .01; });
}

// ---------- effets
export const fx = new T.Group(); scene.add(fx);
// portail : tourbillon, cadre de cubes en orbite
export const portail = new T.Group(); fx.add(portail);
const spiraleTex = k => canvasTex(512, 512, g => {
  const r = g.createRadialGradient(256, 256, 0, 256, 256, 250); r.addColorStop(0, k ? 'rgba(255,255,255,.95)' : '#05030f'); r.addColorStop(.3, k ? 'rgba(90,200,255,.25)' : '#1b0f52'); r.addColorStop(.8, k ? 'rgba(80,120,255,.1)' : '#3a4fe0'); r.addColorStop(1, 'rgba(90,220,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.lineCap = 'round'; for (let b = 0; b < 7; b++) { g.strokeStyle = k ? 'rgba(170,240,255,.8)' : 'rgba(140,90,255,.85)'; for (let i = 0; i < 60; i++) { const a = b * D * 2 / 7 + i * .055, q = 18 + i * 3.7; g.lineWidth = 1 + i * (k ? .1 : .3); g.beginPath(); g.arc(256, 256, q, a, a + .09); g.stroke(); } }
});
const disques = [0, 1].map(k => { const m = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ map: spiraleTex(k), transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: k ? T.AdditiveBlending : T.NormalBlending })); m.position.z = k * .04; portail.add(m); return m; });
const anneau = new T.Mesh(new T.TorusGeometry(1, .035, 8, 60), new T.MeshBasicMaterial({ color: '#a8f0ff', fog: false })); portail.add(anneau);
const aura0 = halo('#4a7bff', 3.6); aura0.position.z = -.1; portail.add(aura0);
const orbite = [...Array(16)].map((_, i) => { const b = box(.11, .11, .11, new T.MeshBasicMaterial({ color: i % 3 ? BLEU : '#a070ff', fog: false })); b.castShadow = false; portail.add(b); return b; });
export function ouvre(x, y, z, r, t, ry = 0) { portail.visible = true; portail.position.set(x, y, z); portail.scale.setScalar(Math.max(.001, r)); portail.rotation.y = ry; disques[0].rotation.z = -t * 1.3; disques[1].rotation.z = -t * 2.6; orbite.forEach((b, i) => { const a = i * D / 8 + t * (.8 + (i % 3) * .3), q = 1.12 + .1 * Math.sin(t * 3 + i * 2); b.position.set(Math.cos(a) * q, Math.sin(a) * q, .1 * Math.sin(t * 2 + i)); b.rotation.set(t * 2 + i, t + i, 0); }); }
// aura : traits de lumière qui montent
export const aura = new T.Group(); fx.add(aura); const auraM = new T.MeshBasicMaterial({ color: BLEU, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
const traits = [...Array(30)].map((_, i) => { const b = new T.Mesh(new T.BoxGeometry(.045, 1, .045), auraM); aura.add(b); b.a = i * 2.4; b.r = .7 + (i * 37 % 10) / 14; b.v = 1.6 + (i * 53 % 10) / 5; return b; });
const auraH = halo(BLEU, 4), cercle = new T.Mesh(new T.RingGeometry(.86, 1, 48), new T.MeshBasicMaterial({ color: BLEU, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); cercle.rotation.x = -D / 2; aura.add(auraH, cercle);
export function rayonne(x, y, z, r, t, k = 1, onde = null) { // k : force ; onde : 0..1, cercle qui s'étend au sol
  const c = couleurRang(r) === couleurRang('E') ? BLEU : couleurRang(r); aura.visible = true; aura.position.set(x, y, z); for (const m of [auraM, auraH.material, cercle.material]) m.color.set(c);
  auraM.opacity = .75 * k; auraH.material.opacity = .4 * k; auraH.position.y = 1.2; auraH.scale.setScalar(4.4 * k);
  for (const b of traits) { const h = ((t * b.v + b.a) % 2.6); b.position.set(Math.sin(b.a) * b.r, h * 1.25, Math.cos(b.a) * b.r); b.scale.y = (.25 + .5 * Math.sin(h / 2.6 * D)) * k + .01; }
  cercle.visible = onde !== null; if (onde !== null) { cercle.scale.setScalar(.6 + ease(onde) * 4.5); cercle.position.y = .06; cercle.material.opacity = 1 - onde; }
}
const oeil = [-1, 1].map(s => { const h = halo(BLEU, .42); h.position.set(s * .13, .33, .4); sacha.head.add(h); return h; });
export const poingH = halo('#ffd13f', 1.5); poingH.position.set(0, -.55, .05); sacha.armR.add(poingH);
// poussière et débris de pierre
export const nuages = [...Array(22)].map((_, i) => { const h = halo(i % 2 ? '#a9b2cc' : '#8b93b3', 2, false); fx.add(h); h.a = i * 2.1; h.r = .8 + (i * 31 % 10) / 5; return h; });
export function poussiere(x, z, s, k = 1) { nuages.forEach((h, i) => { h.visible = true; const e = 1 - Math.exp(-s * 2.2); h.position.set(x + Math.sin(h.a) * h.r * (1 + e * 1.6), .4 + e * (.5 + (i % 4) * .55), z + Math.cos(h.a) * h.r * (1 + e * 1.1)); h.scale.setScalar(1.2 + e * 2.6); h.material.opacity = k * .5 * Math.exp(-s * .9); }); }
export const debris = [...Array(26)].map((_, i) => { const q = .16 + (i * 43 % 10) / 22, b = box(q, q, q, M(['#5d6478', '#474d60', '#6c7489'][i % 3], { roughness: .95 })); fx.add(b); b.a = i * 2.4; b.q = q; b.v = 1.4 + (i * 71 % 10) / 3; return b; });
export function eclats(x, y, z, s) { debris.forEach((b, i) => { b.visible = true; const e = Math.min(s, 1.1) * b.v; b.position.set(x + Math.sin(b.a) * e, Math.max(b.q / 2, y + (2 + i % 4) * s - 7 * s * s), z + Math.cos(b.a) * e); const r = Math.min(s, .9); b.rotation.set(r * (3 + i % 5), r * (2 + i % 3), 0); }); }
// fenêtre de quête : modifier `quete` au début de l'épisode pour changer le texte
export const quete = { alerte: 'NOUVELLE QUÊTE', l1: 'Protéger quelqu\'un', l2: 'de plus faible que toi' };
const pTex = canvasTex(1000, 760, () => {});
export const panneau = new T.Mesh(new T.PlaneGeometry(2.5, 1.9), new T.MeshBasicMaterial({ map: pTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); fx.add(panneau); let pEtat = -1;
export function fenetre(e) { // 0 : alerte, 1 : quête, 2 : OUI choisi
  if (e === pEtat) return; pEtat = e; const g = pTex.image.getContext('2d'); g.clearRect(0, 0, 1000, 760); g.shadowBlur = 0; g.fillStyle = 'rgba(8,22,66,.84)'; g.fillRect(24, 24, 952, 712);
  g.shadowColor = BLEU; g.shadowBlur = 24; g.strokeStyle = '#8fe9ff'; g.lineWidth = 8; g.strokeRect(24, 24, 952, 712); g.lineWidth = 18; for (const [x, y, a, b] of [[24, 24, 1, 1], [976, 24, -1, 1], [24, 736, 1, -1], [976, 736, -1, -1]]) { g.beginPath(); g.moveTo(x + a * 80, y); g.lineTo(x, y); g.lineTo(x, y + b * 80); g.stroke(); }
  g.textAlign = 'center'; const T1 = (s, y, p, c = '#fff') => { g.font = `800 ${p}px Baloo`; g.fillStyle = c; g.fillText(s, 500, y); };
  if (!e) { T1('!', 330, 300, '#ffd13f'); T1(quete.alerte, 500, 104); T1('Visible par toi seul', 610, 58, '#a9efff'); }
  else { T1('QUÊTE', 150, 88, '#ffd13f'); T1(quete.l1, 280, 84); T1(quete.l2, 375, 84); T1('ACCEPTER ?', 500, 66, '#a9efff');
    [['OUI', 290], ['NON', 710]].forEach(([s, x], i) => { const on = e === 2 && !i; g.lineWidth = 6; g.fillStyle = on ? '#4fd8ff' : 'rgba(60,130,220,.35)'; g.fillRect(x - 150, 560, 300, 120); g.strokeRect(x - 150, 560, 300, 120); g.font = '800 82px Baloo'; g.fillStyle = on ? '#06203c' : '#fff'; g.fillText(s, x, 650); }); }
  pTex.needsUpdate = true;
}

// ---------- raccourcis de mise en scène
export const cle = (x, y, z, i = 9) => ({ p: [x, y, z], c: '#ffe0bd', i }); // lumière douce sur les visages
export const nuit = (z = -3) => { street.visible = true; setLight('night', [0, 0, z]); };
export const furie = { brow: 'angry', mouth: 'line' }, peur = { brow: 'sad', eyes: 'wide', mouth: 'wavy' }, cri = { brow: 'up', eyes: 'wide', mouth: 'o' };
export const yeuxB = k => oeil.forEach(h => { h.visible = k > 0; h.material.opacity = k; });
export const pop = s => 1 + .9 * Math.exp(-s * 9); // le badge claque en changeant de rang
const oeilN = [-1, 1].map(s => { const h = halo(BLEU, .4); h.position.set(s * .13, .33, .4); nour.head.add(h); return h; });
export const yeuxN = k => oeilN.forEach(h => { h.visible = k > 0; h.material.opacity = k * .9; });
// remise à zéro au début de chaque image (à passer à film)
export function remise() {
  for (const o of [portail, aura, panneau, colis, poingH, ...nuages, ...debris]) o.visible = false; yeuxB(0); yeuxN(0); poingH.scale.setScalar(1.5);
  sacha.badge.rang('E'); nour.badge.rang('E'); foule.forEach((c, i) => c.badge.rang(RG[i], .85)); rois.forEach(c => c.badge.rang('S'));
}
