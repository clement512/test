// Épisode 2, « Rang E » : personnages et mise en scène, plan par plan.
import * as T from 'three';
import { scene, S, box, M, canvasTex, ease, seg, mix, clamp, makeChar, badge, couleurRang, halo, at, look, sad, happy } from '../../moteur/moteur.js';
import { street, school, setLight, tableau } from '../../moteur/decors.js';
import { film } from '../../moteur/film.js';

const BLEU = '#4fd8ff', D = Math.PI;
tableau('RÈGLE N°1', ['ON NE CHANGE', 'JAMAIS', 'DE RANG']);

// ---------- personnages
const N = o => makeChar({ lantern: false, ...o });
const sacha = badge(N({ top: '#4a6a8f', pants: '#23283b', hair: '#1c1a26', acc: BLEU, skin: '#e2b08a', kind: 'hoodie' }));
const nour = badge(N({ top: '#f07fa8', pants: '#5a3f7a', hair: '#3a2320', acc: '#ffd45e', skin: '#d9a074', kind: 'stripe', style: 'long', s: .74 }));
const prof = badge(N({ top: '#6a4f9a', hair: '#d9d9e2', acc: '#8f2f3a', style: 'bun', kind: 'jacket', glasses: 1 }), 'B', 3.05);
const or = M('#ffc93a', { metalness: .55, roughness: .3 });
const rois = [['#f4efe4', '#7a4a25', '#c8922a'], ['#7e1f3f', '#d8b060', '#ffd45e'], ['#2a3f8f', '#2b1b14', '#ffd45e']].map(([top, hair, acc]) => {
  const c = badge(N({ top, hair, acc, kind: 'suit', pants: '#2a2434' }), 'S', 3.2);
  const k = new T.Group(); k.position.y = .84; const tour = new T.Mesh(new T.CylinderGeometry(.34, .34, .13, 24), or); tour.castShadow = true; k.add(tour);
  for (let i = 0; i < 8; i++) { const a = i * D / 4, b = box(.11, .2, .07, or, Math.sin(a) * .31, .14, Math.cos(a) * .31); b.rotation.y = a; k.add(b); } c.head.add(k); return c;
});
const tops = ['#3f6fb0', '#b0484f', '#4f8a4a', '#c78a3a', '#7a59a8', '#2f8f9c', '#b5607f', '#8a6a4a', '#5a78c0', '#a04f33'], hairs = ['#2b1b14', '#7a4a25', '#c99a4b', '#191722', '#9b3f22'], skins = ['#f0c29a', '#8d5a3b', '#c98d63', '#f6d4b5'], RG = 'DCBAECDBEC';
const foule = tops.map((c, i) => badge(N({ top: c, hair: hairs[i % 5], skin: skins[i % 4], acc: tops[(i + 4) % 10], hat: i % 4 === 1 ? 'beanie' : 0, kind: ['plaid', 'hoodie', 'stripe', 'jacket'][i % 4], style: i % 4 === 2 ? 'long' : i % 5 === 3 ? 'pig' : 'short', s: .92 + (i % 3) * .07 }), RG[i], i % 4 === 1 ? 3.25 : 2.95));
const eleves = [0, 1, 2, 3, 4, 5].map(i => badge(N({ top: tops[(i * 3 + 1) % 10], hair: hairs[(i + 2) % 5], skin: skins[(i + 1) % 4], acc: tops[i], kind: ['stripe', 'hoodie', 'plaid'][i % 3], style: ['short', 'long', 'short', 'bun', 'short', 'pig'][i], s: .72 }), 'DECEBE'[i]));
const golem = N({ top: '#5d6478', pants: '#474d60', hair: '#3b4152', skin: '#6c7489', shoe: '#363b4a', kind: 'pierre', style: 'bald', s: 2.7 });
{ const r = c => M(c, { roughness: .95 }), yeux = new T.MeshBasicMaterial({ color: '#7ff0ff' });
  golem.head.add(box(.78, .2, .76, r('#4a5164'), 0, .6, 0), box(.2, .28, .2, r('#3f4556'), -.28, .78, 0), box(.24, .2, .24, r('#58607a'), .2, .75, -.1), box(.62, .1, .12, r('#3f4556'), 0, .44, .34));
  for (const s of [-1, 1]) { golem.head.add(box(.15, .07, .06, yeux, s * .15, .34, .345)); const h = halo(BLEU, .5); h.position.set(s * .15, .34, .42); golem.head.add(h); }
  golem.torso.add(box(.5, .34, .5, r('#4a5164'), -.46, .42, 0), box(.46, .4, .46, r('#58607a'), .48, .42, -.02), box(.3, .2, .16, r('#4a5164'), .1, -.2, .24));
  for (const a of [golem.armL, golem.armR]) a.add(box(.54, .46, .54, r('#4a5164'), 0, -.5, 0)); }
// pile de colis
const colis = new T.Group(); sacha.body.add(colis);
const cartons = [['#c98b4e', .8, .36], ['#b0484f', .66, .3], ['#d9a86a', .72, .34], ['#5a78c0', .54, .28], ['#c98b4e', .6, .3]].map(([c, w, h]) => { const g = new T.Group(); g.add(box(w, h, .56, c), box(.09, h + .01, .57, '#f4e3b0'), box(w + .01, .07, .57, '#f4e3b0')); colis.add(g); g.h = h; return g; });
function pile(t, chute = 0) {
  colis.visible = true; let y = .22; cartons.forEach((g, i) => { const w = .035 * i * Math.sin(t * 5 + i * .5); g.position.set(w * 1.6 + chute * (i + 1) * .32, Math.max(-.7 + i * .02, y + g.h / 2 - chute * chute * (2.2 + i * .75)), .62 + chute * .5 * (i % 2 + .4)); g.rotation.set(chute * i * .7, chute * i * .5, w * .8 - chute * (1 + i * .35)); y += g.h + .01; });
}

// ---------- effets
const fx = new T.Group(); scene.add(fx);
// portail : tourbillon, cadre de cubes en orbite
const portail = new T.Group(); fx.add(portail);
const spiraleTex = k => canvasTex(512, 512, g => {
  const r = g.createRadialGradient(256, 256, 0, 256, 256, 250); r.addColorStop(0, k ? 'rgba(255,255,255,.95)' : '#05030f'); r.addColorStop(.3, k ? 'rgba(90,200,255,.25)' : '#1b0f52'); r.addColorStop(.8, k ? 'rgba(80,120,255,.1)' : '#3a4fe0'); r.addColorStop(1, 'rgba(90,220,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.lineCap = 'round'; for (let b = 0; b < 7; b++) { g.strokeStyle = k ? 'rgba(170,240,255,.8)' : 'rgba(140,90,255,.85)'; for (let i = 0; i < 60; i++) { const a = b * D * 2 / 7 + i * .055, q = 18 + i * 3.7; g.lineWidth = 1 + i * (k ? .1 : .3); g.beginPath(); g.arc(256, 256, q, a, a + .09); g.stroke(); } }
});
const disques = [0, 1].map(k => { const m = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ map: spiraleTex(k), transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: k ? T.AdditiveBlending : T.NormalBlending })); m.position.z = k * .04; portail.add(m); return m; });
const anneau = new T.Mesh(new T.TorusGeometry(1, .035, 8, 60), new T.MeshBasicMaterial({ color: '#a8f0ff', fog: false })); portail.add(anneau);
const aura0 = halo('#4a7bff', 3.6); aura0.position.z = -.1; portail.add(aura0);
const orbite = [...Array(16)].map((_, i) => { const b = box(.11, .11, .11, new T.MeshBasicMaterial({ color: i % 3 ? BLEU : '#a070ff', fog: false })); b.castShadow = false; portail.add(b); return b; });
function ouvre(x, y, z, r, t, ry = 0) { portail.visible = true; portail.position.set(x, y, z); portail.scale.setScalar(Math.max(.001, r)); portail.rotation.y = ry; disques[0].rotation.z = -t * 1.3; disques[1].rotation.z = -t * 2.6; orbite.forEach((b, i) => { const a = i * D / 8 + t * (.8 + (i % 3) * .3), q = 1.12 + .1 * Math.sin(t * 3 + i * 2); b.position.set(Math.cos(a) * q, Math.sin(a) * q, .1 * Math.sin(t * 2 + i)); b.rotation.set(t * 2 + i, t + i, 0); }); }
// aura : traits de lumière qui montent
const aura = new T.Group(); fx.add(aura); const auraM = new T.MeshBasicMaterial({ color: BLEU, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
const traits = [...Array(30)].map((_, i) => { const b = new T.Mesh(new T.BoxGeometry(.045, 1, .045), auraM); aura.add(b); b.a = i * 2.4; b.r = .7 + (i * 37 % 10) / 14; b.v = 1.6 + (i * 53 % 10) / 5; return b; });
const auraH = halo(BLEU, 4), cercle = new T.Mesh(new T.RingGeometry(.86, 1, 48), new T.MeshBasicMaterial({ color: BLEU, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); cercle.rotation.x = -D / 2; aura.add(auraH, cercle);
function rayonne(x, y, z, r, t, k = 1, onde = null) { // k : force ; onde : 0..1, cercle qui s'étend au sol
  const c = couleurRang(r) === couleurRang('E') ? BLEU : couleurRang(r); aura.visible = true; aura.position.set(x, y, z); for (const m of [auraM, auraH.material, cercle.material]) m.color.set(c);
  auraM.opacity = .75 * k; auraH.material.opacity = .4 * k; auraH.position.y = 1.2; auraH.scale.setScalar(4.4 * k);
  for (const b of traits) { const h = ((t * b.v + b.a) % 2.6); b.position.set(Math.sin(b.a) * b.r, h * 1.25, Math.cos(b.a) * b.r); b.scale.y = (.25 + .5 * Math.sin(h / 2.6 * D)) * k + .01; }
  cercle.visible = onde !== null; if (onde !== null) { cercle.scale.setScalar(.6 + ease(onde) * 4.5); cercle.position.y = .06; cercle.material.opacity = 1 - onde; }
}
const oeil = [-1, 1].map(s => { const h = halo(BLEU, .42); h.position.set(s * .13, .33, .4); sacha.head.add(h); return h; });
const poingH = halo('#ffd13f', 1.5); poingH.position.set(0, -.55, .05); sacha.armR.add(poingH);
// poussière et débris de pierre
const nuages = [...Array(22)].map((_, i) => { const h = halo(i % 2 ? '#a9b2cc' : '#8b93b3', 2, false); fx.add(h); h.a = i * 2.1; h.r = .8 + (i * 31 % 10) / 5; return h; });
function poussiere(x, z, s, k = 1) { nuages.forEach((h, i) => { h.visible = true; const e = 1 - Math.exp(-s * 2.2); h.position.set(x + Math.sin(h.a) * h.r * (1 + e * 1.6), .4 + e * (.5 + (i % 4) * .55), z + Math.cos(h.a) * h.r * (1 + e * 1.1)); h.scale.setScalar(1.2 + e * 2.6); h.material.opacity = k * .5 * Math.exp(-s * .9); }); }
const debris = [...Array(26)].map((_, i) => { const q = .16 + (i * 43 % 10) / 22, b = box(q, q, q, M(['#5d6478', '#474d60', '#6c7489'][i % 3], { roughness: .95 })); fx.add(b); b.a = i * 2.4; b.q = q; b.v = 1.4 + (i * 71 % 10) / 3; return b; });
function eclats(x, y, z, s) { debris.forEach((b, i) => { b.visible = true; const e = Math.min(s, 1.1) * b.v; b.position.set(x + Math.sin(b.a) * e, Math.max(b.q / 2, y + (2 + i % 4) * s - 7 * s * s), z + Math.cos(b.a) * e); const r = Math.min(s, .9); b.rotation.set(r * (3 + i % 5), r * (2 + i % 3), 0); }); }
// fenêtre de quête
const pTex = canvasTex(1000, 760, () => {}), panneau = new T.Mesh(new T.PlaneGeometry(2.5, 1.9), new T.MeshBasicMaterial({ map: pTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); fx.add(panneau); let pEtat = -1;
function fenetre(e) { // 0 : alerte, 1 : quête, 2 : OUI choisi
  if (e === pEtat) return; pEtat = e; const g = pTex.image.getContext('2d'); g.clearRect(0, 0, 1000, 760); g.shadowBlur = 0; g.fillStyle = 'rgba(8,22,66,.84)'; g.fillRect(24, 24, 952, 712);
  g.shadowColor = BLEU; g.shadowBlur = 24; g.strokeStyle = '#8fe9ff'; g.lineWidth = 8; g.strokeRect(24, 24, 952, 712); g.lineWidth = 18; for (const [x, y, a, b] of [[24, 24, 1, 1], [976, 24, -1, 1], [24, 736, 1, -1], [976, 736, -1, -1]]) { g.beginPath(); g.moveTo(x + a * 80, y); g.lineTo(x, y); g.lineTo(x, y + b * 80); g.stroke(); }
  g.textAlign = 'center'; const T1 = (s, y, p, c = '#fff') => { g.font = `800 ${p}px Baloo`; g.fillStyle = c; g.fillText(s, 500, y); };
  if (!e) { T1('!', 330, 300, '#ffd13f'); T1('NOUVELLE QUÊTE', 500, 104); T1('Visible par toi seul', 610, 58, '#a9efff'); }
  else { T1('QUÊTE', 150, 88, '#ffd13f'); T1('Protéger quelqu\'un', 280, 84); T1('de plus faible que toi', 375, 84); T1('ACCEPTER ?', 500, 66, '#a9efff');
    [['OUI', 290], ['NON', 710]].forEach(([s, x], i) => { const on = e === 2 && !i; g.lineWidth = 6; g.fillStyle = on ? '#4fd8ff' : 'rgba(60,130,220,.35)'; g.fillRect(x - 150, 560, 300, 120); g.strokeRect(x - 150, 560, 300, 120); g.font = '800 82px Baloo'; g.fillStyle = on ? '#06203c' : '#fff'; g.fillText(s, x, 650); }); }
  pTex.needsUpdate = true;
}

// ---------- mise en scène
const cle = (x, y, z, i = 9) => ({ p: [x, y, z], c: '#ffe0bd', i }); // lumière douce sur les visages
const nuit = (z = -3) => { street.visible = true; setLight('night', [0, 0, z]); };
golem.ph = 0; // pas du géant à t = k·π/3,2 (calé dans sons.py)
const PZ = -12, lumPortail = (i = 60) => ({ p: [0, 3, PZ + 1.5], c: '#5a8cff', i, d: 26 });
const marcheG = (t, ex = {}) => golem.walk(t, 3.2, { ar: .2 - .5 * Math.sin(t * 3.2 + golem.ph * 3), al: .2 + .5 * Math.sin(t * 3.2 + golem.ph * 3), bx: .08, ...ex });
const furie = { brow: 'angry', mouth: 'line' }, peur = { brow: 'sad', eyes: 'wide', mouth: 'wavy' }, cri = { brow: 'up', eyes: 'wide', mouth: 'o' };
const yeuxB = k => oeil.forEach(h => { h.visible = k > 0; h.material.opacity = k; });
const pop = s => 1 + .9 * Math.exp(-s * 9); // le badge claque en changeant de rang

const shots = {
  hook(p, s, t) { nuit(0); at(sacha, 0, mix(-1.4, .6, p)); sacha.walk(t, 7, { ar: -.8 * Math.sin(t * 7 + sacha.ph * 3), hx: .12 }); sacha.setFace({ brow: 'sad', mouth: 'line' }, t); S.lights = [cle(.8, 2.6, mix(1.6, 3.6, p), 12)];
    [[-1.7, -2.6], [1.65, -3.2], [-.8, -5.4], [2.2, -6.6], [-2.3, -7.4], [.7, -9]].forEach(([x, z], i) => { const c = foule[i]; at(c, x, z + s * 1.2); c.walk(t, 7, { ar: 0 }); c.setFace(i % 2 ? happy : { mouth: 'smile' }, t); });
    look(mix(.9, .25, ease(p)), mix(2.3, 2.2, p), mix(6.6, 5.1, ease(p)), 0, mix(2.1, 2.3, p), mix(-1.4, .6, p)); },
  regle(p, s, t) { school.visible = true; setLight('warm', [0, 0, -1]); at(prof, 1.45, -3.2, -.3); prof.pose({ alz: 2.0 + .12 * Math.sin(s * 9), hy: -.2 }); prof.setFace({ brow: 'angry', mouth: s % .4 < .2 ? 'o' : 'line' }, t);
    eleves.forEach((k, i) => { at(k, [-1.7, 0, 1.7][i % 3], i < 3 ? -.35 : 1.95, D, -.12); k.pose({ al: .9, ar: .9, hx: -.12 + .05 * Math.sin(t * 2 + i) }); k.badge.rang('DECEBE'[i], .8, i < 3 ? 1 : 0); });
    look(mix(0, -.5, ease(p)), mix(3.0, 3.2, p), mix(.9, 7.8, ease(p * 1.1)), 0, mix(3.1, 2.15, ease(p)), -4); },
  rois(p, s, t) { nuit(0); rois.forEach((c, i) => { at(c, [0, -1.25, 1.25][i], [.3, -1.1, -1.3][i] + s * .8); c.walk(t, 5, { ar: 0, hx: -.16, alz: .15, arz: .15 }); c.setFace({ brow: 'up', eyes: i ? 'closed' : 'open', mouth: 'smile' }, t); });
    S.lights = [{ p: [0, 2.6, 4], c: '#ffd58a', i: 16 }]; look(mix(-1, -.4, p), 1.15, mix(6.2, 7.2, p), 0, 2.15, .5, 44); },
  sacs(p, s, t) { nuit(0); at(sacha, .75 - s * .25, 1 + s * .15, -1.2); S.lights = [cle(-1, 2.8, 3.6, 13)]; sacha.walk(t, 5, { al: 1.35, ar: 1.35, bx: -.1, hy: .75 }); sacha.setFace(peur, t); pile(t * 1.2); rois.slice(0, 2).forEach((c, i) => { at(c, [-1.2, 1.3][i], -1.6 + s * .5); c.walk(t, 5, { ar: 0, hx: -.1 }); c.setFace(happy, t); });
    look(mix(-.7, -1, p), 1.9, mix(6.1, 5.9, p), .05, 1.95, 1.2, 42); },
  faible(p, s, t) { nuit(0); const f = seg(p, .42, .75) * 1.05; S.lights = [cle(-.6, 2.6, 3.8, 12)]; at(sacha, .3 * (1 - seg(p, .5, .8)), 1.2, mix(-1.2, -.1, seg(p, .55, .8))); sacha.pose({ al: mix(1.35, .5, seg(p, .45, .6)), ar: mix(1.35, .5, seg(p, .45, .6)), hx: p > .6 ? .28 : 0, hy: .75 * (1 - seg(p, .5, .7)) }); pile(t * 1.2, f); sacha.setFace(p < .5 ? peur : { ...sad, eyes: p > .8 ? 'closed' : 'open', ly: 1 }, t); sacha.badge.rang('E', 1 + .35 * seg(p, .1, .25));
    look(mix(-.7, -.3, ease(p)), 2.05, mix(5.8, 5.0, ease(p)), 0, mix(1.95, 2.2, p), 1.2, 42); },
  portail(p, s, t) { nuit(-4); const o = seg(p, .12, .5); S.lights = [lumPortail(110 * o)]; ouvre(0, 3.1, PZ, 3 * o * (1 + .03 * Math.sin(t * 9)), t); S.shake = .05 * o * (1 - p * .5); if (p > .1 && p < .3) S.flash = ['#bfe9ff', .7 * (1 - Math.abs(p - .18) / .1)];
    at(sacha, .15, 1.6, D); sacha.pose({ al: .2 * o, ar: .2 * o, bx: -.08 * o }); [[-1.8, -2.5], [1.9, -3.4], [-2.4, -5]].forEach(([x, z], i) => { const c = foule[i + 3]; at(c, x, z, D); c.pose({ bx: -.12 * o, alz: .4 * o, arz: .4 * o }); });
    look(mix(.9, .5, p), mix(2.3, 1.8, p), mix(6.6, 5.2, ease(p)), 0, mix(2.2, 2.7, p), -6, 44); },
  geant(p, s, t) { nuit(-6); S.lights = [lumPortail(120)]; ouvre(0, 3.1, PZ, 3.1, t); at(golem, 0, mix(-13.2, -7.6, p)); marcheG(t); const pas = Math.abs(Math.cos(t * 3.2 + golem.ph * 3)); S.shake = .07 * Math.pow(pas, 8); poussiere(0, mix(-12, -7.6, p), .35, .5);
    look(1.1, .55, mix(-2.2, -2.7, p), 0, mix(3, 3.7, p), -9, 58); },
  fuite(p, s, t) { nuit(-3); S.lights = [lumPortail(110)]; ouvre(0, 3.1, PZ, 3.1, t); at(golem, 0, mix(-9.5, -7.4, p)); marcheG(t); const run = p > .52, z = Math.max(0, s - 1.95);
    rois.forEach((c, i) => { at(c, [0, -1.35, 1.35][i], [-.6, -1.4, -1.9][i] + z * 2.3, run ? 0 : D); if (run) c.walk(t, 15, { alz: 2.5, arz: 2.5, al: 0, ar: 0, bx: .12 }); else c.pose({ bx: -.12, hx: -.2 }); c.setFace(cri, t); });
    look(.3, mix(1.7, 1.5, p), mix(4.6, 6.2, p), 0, 2.3, -3, 48); },
  petite(p, s, t) { nuit(-3); S.lights = [lumPortail(90), { p: [0, 2.5, 2.5], c: '#ffd9b0', i: 7 }]; ouvre(0, 3.1, PZ, 3.1, t); at(golem, .2, mix(-7, -6.2, p)); marcheG(t); at(nour, 0, -.2); nour.pose({}); nour.setFace({ mouth: 'line' }, t);
    look(mix(-.5, -.2, p), mix(1.2, 1.35, p), mix(4.4, 3, ease(p)), 0, mix(1.9, 1.75, p), -.2, 46); },
  devant(p, s, t) { nuit(-2); const e = seg(p, .42, .66); S.lights = [{ p: [0, 3, -6], c: '#6a98ff', i: 30 }, cle(-1.5, 2.6, -4.4, 8)]; at(nour, .15, -.3, D); nour.pose({ hx: -.1 }); nour.setFace({ mouth: 'line' }, t); at(sacha, mix(-2.7, 0, e), -1.7, mix(D * .75, D, e)); const j = .02 * Math.sin(t * 45); if (e > .02 && e < .98) sacha.walk(t, 14); else sacha.pose({ alz: 1.35 * e + j, arz: 1.35 * e - j, hz: j * 1.5, hx: -.12 * e }); sacha.setFace(p < .42 ? { ...peur, mouth: 'wavy' } : { brow: 'angry', mouth: 'wavy' }, t); sacha.badge.rang('E', .8);
    look(mix(-2.9, -.6, seg(p, .36, .7)), mix(1.8, 1.5, p), mix(-5.4, -6.3, p), mix(-2.7, .05, seg(p, .36, .66)), 1.95, -1.6, 42); },
  fenetre(p, s, t) { nuit(-4); S.PK = 1; const o = seg(p, .14, .22); S.lights = [{ p: [0, 2.6, -3], c: BLEU, i: 20 * o }, lumPortail(80)]; ouvre(0, 3.1, PZ, 3.1, t); at(golem, 0, -7.6); golem.pose({ al: .3, ar: .3, bx: .1 }); at(sacha, 0, -1.6, D); sacha.badge.rang('E', 1, 0); const j = .012 * Math.sin(t * 40) * (1 - o); sacha.pose({ alz: 1.2 * (1 - o * .75) + j, arz: 1.2 * (1 - o * .75) - j, hx: -.18 * o });
    fenetre(0); panneau.visible = o > 0; panneau.position.set(0, 3.42, -2.9); panneau.scale.set(.86 * o, .05 + .81 * seg(p, .19, .28), 1); if (p > .13 && p < .22) S.flash = [BLEU, .45 * (1 - Math.abs(p - .17) / .05)]; look(mix(.5, 0, ease(p)), mix(2.9, 3.3, seg(p, 0, .3)), mix(3.0, 2.7, p), 0, 3.0, -2.9, 42); },
  quete(p, s, t) { nuit(-4); S.lights = [{ p: [0, 2.6, -3], c: BLEU, i: 20 }, lumPortail(80)]; ouvre(0, 3.1, PZ, 3.1, t); at(golem, 0, -7.4); golem.pose({ al: .3 + 1.9 * p, ar: .3, bx: .1 }); at(sacha, 0, -1.6, D); sacha.badge.rang('E', 1, 0); sacha.pose({ hx: -.18, ar: 1.7 * seg(p, .7, .95) }); fenetre(p > .93 ? 2 : 1); panneau.visible = true; panneau.position.set(0, 3.42 + .02 * Math.sin(t * 2), -2.9); panneau.scale.set(.86, .86, 1); look(0, 3.3, mix(2.7, 2.35, ease(p)), 0, 3.0, -2.9, 42); },
  oui(p, s, t) { nuit(-2); const k = seg(p, .35, .6); S.lights = [{ p: [0, 2.2, -3.4], c: BLEU, i: 7 + 9 * k }]; at(sacha, 0, -1.6, D); sacha.badge.rang('E', 1, 0); sacha.pose({ hx: .2 * (1 - k), alz: .25 * k, arz: .25 * k }); sacha.setFace(p < .35 ? { eyes: 'closed', mouth: 'line' } : furie, t); yeuxB(k); rayonne(0, 0, -1.6, 'E', t, k); S.shake = .03 * k; if (p > .33 && p < .5) S.flash = ['#d8f6ff', .6 * (1 - (p - .33) / .17)]; look(.25, 1.95, mix(-4.0, -3.6, p), 0, 2.05, -1.6, 40); },
  rangD(p, s, t) { monte('D', s, t); at(sacha, 0, -1.6, D); sacha.pose({ alz: .7, arz: .7, bx: -.12, hx: -.12 }); look(-.8, .5, -5.4, 0, 1.75, -1.6, 48); },
  rangC(p, s, t) { const z = mix(-1.6, -3.6, p); monte('C', s, t, 0, 0, z); at(sacha, 0, z, D); sacha.walk(t, 17, { bx: .25, ar: -.9 * Math.sin(t * 17 + sacha.ph * 3), al: .9 * Math.sin(t * 17 + sacha.ph * 3) }); at(golem, 0, -8.2); golem.pose({ al: 2.4, ar: .3 }); look(3.3, 1.7, z - 2.0, -.2, 2.15, z - .4, 58); },
  rangB(p, s, t) { const y = Math.sin(clamp(p * 1.1) * D) * 1.9; monte('B', s, t, -.2, y, -4.2); at(golem, 0, -7.4); golem.pose({ al: mix(2.6, 1.0, seg(p, .1, .5)), ar: .2, bx: .25 }); at(sacha, -.2, -4.2, D, y); sacha.pose({ ll: .9, lr: -.5, alz: 1.2, arz: 1.2 }); if (p > .5) { poussiere(-1.4, -4.2, s - .35, .9); S.shake = .1 * (1 - p); } look(2.8, 1.5, .9, -.1, 3.1, -5.6, 54); },
  rangA(p, s, t) { const y = mix(.3, 3.6, ease(p)), z = mix(-3.4, -4.7, p); monte('A', s, t, 0, y, z); at(golem, 0, -7.6); golem.pose({ al: 1, ar: 1, hx: -.3 }); at(sacha, 0, z, D, y); sacha.pose({ ar: -.9, al: 1.2, ll: .8, lr: -.4, bx: .1 }); poingH.visible = true; look(1.5, .9, .6, 0, mix(2.6, 4.1, p), -5.5, 54); },
  poing(p, s, t) { const I = .92, ap = s - I; nuit(-6); ouvre(0, 3.1, PZ, 3.1 * (1 - seg(p, .6, .95)), t);
    if (ap < 0) { const k = s / I, z = mix(-4.7, -6.2, ease(k)); S.lights = [{ p: [0, 4.6, z], c: '#ffd13f', i: 40 * k }, lumPortail(80)]; at(golem, 0, -7.6); golem.pose({ al: -.4, ar: -.4, alz: .5, arz: .5, hx: -.2, bx: -.12 * k }); at(sacha, 0, z, D, 3.3); sacha.pose({ ar: mix(-1.2, 1.7, Math.pow(k, 4)), al: mix(1.4, -.6, Math.pow(k, 4)), bx: .3, ll: .7, lr: .2 }); sacha.setFace(furie, t); sacha.badge.rang('A', 1, 1 - k); yeuxB(1); poingH.visible = true; poingH.scale.setScalar(1.2 + 2 * k); rayonne(0, 3.3, z, 'S', t, .8); look(mix(2.7, 2.4, k), 3.3, mix(-.6, -1.6, k), 0, 4.4, -6.4, 48); }
    else { S.lights = [{ p: [0, 3.4, -5.4], c: '#ffd13f', i: 60 * Math.exp(-ap * 1.2) + 14 }]; S.flash = ['#fffbe8', 1.1 - ap * 3.2]; S.shake = .22 * Math.exp(-ap * 3); at(golem, 0, -7.6 - Math.min(ap, .6)); golem.pose({}); golem.breakUp(ap * .75); eclats(0, 4, -7.4, ap * .85); poussiere(0, -7.6, ap, 1.1);
      const y = Math.max(0, 3.3 - 5 * ap * ap); at(sacha, 0, -4.9, 0, y); sacha.pose(y > 0 ? { alz: 1, arz: 1, ll: .5 } : { ar: .2, al: .2, hx: .1 }); sacha.setFace(furie, t); yeuxB(1); const b = ap - .72; sacha.badge.rang(b > 0 ? 'S' : 'A', b > 0 ? 1.35 * pop(b) : 1, b > 0 ? 1 : 0); rayonne(0, y, -4.9, 'S', t, .9, b > 0 && b < .8 ? b / .8 : null); look(mix(.8, 0, seg(ap, 0, 1.5)), 1.3, mix(1.6, .4, seg(ap, 0, 1.5)), 0, 2.6, -5.6, 50); } },
  foule(p, s, t) { nuit(-3); setLight('hope', [0, 0, -3]); S.lights = [{ p: [0, 3.2, -1.6], c: '#ffd13f', i: 18 }]; at(sacha, 0, -3.4); sacha.pose({ hx: .1 - .1 * seg(p, .4, .6), hy: .5 * Math.sin(s * 1.5) * seg(p, .4, .6) }); sacha.setFace(p < .45 ? furie : { brow: 'up', eyes: 'wide', mouth: 'line', lx: Math.sin(s * 1.5) }, t); sacha.badge.rang('S', 1.35); rayonne(0, 0, -3.4, 'S', t, .55 * (1 - p * .6)); poussiere(0, -4, s + .3, .9); eclats(0, 1, -4.6, 1.3);
    [...foule, ...rois].forEach((c, i) => { const a = -1.15 + i * 2.3 / 12 + D * (i % 2 ? 0 : 0), q = 3.1 + (i % 3) * .75, x = Math.sin(a + D) * q * .95, z = -3.4 + Math.cos(a + D) * q; at(c, x, z, Math.atan2(-x, -3.4 - z)); const h = seg(p, .3 + i * .02, .45 + i * .02); c.pose({ al: 1.9 * h * (i % 2), ar: 1.9 * h * ((i + 1) % 2) }); c.setFace(i % 3 ? { eyes: 'wide', brow: 'up', mouth: 'o' } : { eyes: 'wide', brow: 'up', mouth: 'smile' }, t); });
    look(mix(1.4, -.9, ease(p)), mix(2.4, 3.3, ease(p)), mix(1.2, 4.4, ease(p)), 0, mix(2.2, 1.95, p), -3.4, 46); },
  sourire(p, s, t) { nuit(0); S.lights = [{ p: [.6, 2, 3.2], c: '#ffd9b0', i: 9 }]; const h = seg(p, .42, .6); at(nour, 0, .6, .15); nour.pose({ hx: .2 * (1 - h) }); nour.setFace(h < .5 ? { mouth: 'line', ly: 1 } : { brow: 'normal', mouth: 'smile' }, t); [[-1.6, -2.4], [1.7, -2.9], [.2, -4], [-2.6, -4.2]].forEach(([x, z], i) => { const c = foule[i + 2]; at(c, x, z, D); c.pose({ ar: 1.8 * (i % 2), al: 1.8 * ((i + 1) % 2) }); });
    look(mix(.7, .15, ease(p)), mix(1.75, 1.55, p), mix(4.6, 2.9, ease(p)), 0, mix(1.7, 1.75, p), .6, 42); },
  twist(p, s, t) { nuit(0); const o = seg(p, .22, .42), g = seg(p, .4, .5), b = p > .62; S.lights = [{ p: [.55, 1.5, 1.8], c: '#5a8cff', i: 14 * o }, cle(-.8, 2.3, 3, 8)]; at(nour, 0, .6, .1); nour.pose({ ar: 1.45 * o, arz: .12, hx: .1 * (1 - g) }); nour.setFace({ brow: g > .5 ? 'angry' : 'normal', mouth: 'smile' }, t); ouvre(.55, 1.62 + .03 * Math.sin(t * 3), 1.32, .33 * o, t * 1.4);
    const cl = p > .5 && p < .62 && Math.sin(s * 60) > 0; nour.badge.rang(b || cl ? '?' : 'E', b ? 1.25 * pop((p - .62) * 4.7) : 1); if (g > 0) yeuxN(g); if (b && p < .7) S.shake = .03; look(mix(-.35, -.1, p), mix(1.6, 1.7, p), mix(3.9, 4.15, ease(p)), .12, mix(1.65, 1.78, p), .6, 44); },
};
const oeilN = [-1, 1].map(s => { const h = halo(BLEU, .4); h.position.set(s * .13, .33, .4); nour.head.add(h); return h; });
const yeuxN = k => oeilN.forEach(h => { h.visible = k > 0; h.material.opacity = k * .9; });
function monte(r, s, t, x = 0, y = 0, z = -1.6) { nuit(-4); S.lights = [{ p: [x, y + 2, z + .2], c: couleurRang(r), i: 30 }, lumPortail(70)]; ouvre(0, 3.1, PZ, 3.1, t); S.flash = [couleurRang(r), .55 - s * 4]; S.shake = .06 * Math.exp(-s * 6); sacha.setFace(furie, t); yeuxB(1); sacha.badge.rang(r, 1.35 * pop(s)); rayonne(x, y, z, r, t, 1, Math.min(1, s / .6)); }

film(shots, () => {
  for (const o of [portail, aura, panneau, colis, poingH, ...nuages, ...debris]) o.visible = false; yeuxB(0); yeuxN(0); poingH.scale.setScalar(1.5);
  sacha.badge.rang('E'); nour.badge.rang('E'); foule.forEach((c, i) => c.badge.rang(RG[i], .85)); rois.forEach(c => c.badge.rang('S')); 
});
