// ===================================================================
//  Série « L'histoire du Mexique » (4 parties) — aides partagées
//  Chargé avant scenes.js de chaque partie (projects/mexiqueN/lib.js → ce fichier).
// ===================================================================
const NT = '#06080c', GO = '#e8c56a', GOC = '232,197,106', RD = '#ff3b4a', RDC = '220,45,55', GR = '#2fd17a', GRC = '47,209,122',
  BL = '#5b8dff', BLC = '91,134,255', JD = '#3fe0b5', JDC = '63,224,181', OR = '#ff9a3c', ORC = '255,154,60', PK = '#ff7ab8', PKC = '255,122,184',
  MXG = '#1fa463', MXGC = '31,164,99', GY = '#8a93a6', GYC = '138,147,166';

const LL = {
  mexico: [-99.13, 19.43], teoti: [-98.84, 19.69], palenque: [-91.98, 17.48], chichen: [-88.57, 20.68], calakmul: [-89.81, 18.1], tikal: [-89.62, 17.22],
  uxmal: [-89.77, 20.36], copan: [-89.14, 14.84], sanlorenzo: [-94.75, 17.75], laventa: [-94.04, 18.1], balsas: [-99.9, 18.1], tlaxcala: [-98.24, 19.32],
  veracruz: [-96.13, 19.17], cozumel: [-86.95, 20.42], trinidad: [-79.98, 21.8], texcoco: [-98.88, 19.51], tlacopan: [-99.19, 19.46], seville: [-5.98, 37.39],
  zacatecas: [-102.58, 22.77], guanajuato: [-101.25, 21.02], acapulco: [-99.89, 16.85], manila: [120.98, 14.6], canton: [113.26, 23.13], cadiz: [-6.29, 36.53],
  dolores: [-100.93, 21.16], queretaro: [-100.39, 20.59], puebla: [-98.2, 19.04], alamo: [-98.49, 29.42], sanjacinto: [-95.08, 29.75], coloma: [-120.89, 38.8],
  washington: [-77.04, 38.9], paris: [2.35, 48.85], vienne: [16.37, 48.21], columbus: [-107.64, 31.83], chiapas: [-92.64, 16.74], ottawa: [-75.7, 45.42],
  chihuahua: [-106.08, 28.63], morelos: [-99.1, 18.75], oaxaca: [-96.73, 17.06], monterrey: [-100.31, 25.67], guadalajara: [-103.35, 20.67], tijuana: [-117.04, 32.51]
};
const CAM = {
  mex: [-101.5, 23.2, 1500, 900], meso: [-94.5, 18.6, 2700, 900], central: [-98.9, 19.4, 9000, 900], valley: [-99.05, 19.47, 52000, 880],
  na: [-103, 31, 700, 900], world: [-40, 15, 250, 960], gulf: [-89, 20.5, 2100, 900]
};
const cam = c => merc(c[0], c[1], c[2], c[3]);

// ---------- zones historiques (approximations à grande échelle, découpées par la terre) ----------
const POLY = {
  aztec: [[-100.0, 21.4], [-98.4, 21.7], [-97.3, 21.0], [-96.3, 19.5], [-95.4, 18.6], [-94.6, 18.0], [-95.6, 16.8], [-96.6, 15.7], [-98.4, 16.3], [-100.2, 17.0], [-101.4, 17.7], [-101.6, 18.6], [-100.9, 19.6], [-100.5, 20.6]],
  soconusco: [[-93.4, 15.8], [-92.2, 14.5], [-91.9, 15.0], [-92.8, 16.0]],
  tarasque: [[-103.6, 20.6], [-101.7, 20.4], [-100.8, 19.7], [-101.4, 18.5], [-102.6, 18.0], [-103.6, 18.9]],
  maya: [[-94.0, 18.3], [-90.5, 21.7], [-86.6, 21.7], [-87.4, 18.0], [-88.2, 15.8], [-89.3, 13.8], [-90.8, 13.9], [-92.3, 14.6], [-93.8, 16.4]],
  olmec: [[-96.0, 18.9], [-93.5, 18.7], [-93.2, 17.5], [-95.3, 17.2]],
  lake: [[-99.22, 19.62], [-99.05, 19.66], [-98.92, 19.62], [-98.9, 19.5], [-98.97, 19.42], [-99.05, 19.36], [-99.0, 19.27], [-99.1, 19.24], [-99.2, 19.27], [-99.16, 19.37], [-99.2, 19.46]],
  // territoire cédé en 1848 (hors Texas) et Texas
  cession: [[-124.6, 42], [-106.3, 42], [-106.3, 39.2], [-103.0, 37.0], [-103.0, 32.0], [-106.6, 32.0], [-106.5, 31.8], [-108.2, 31.8], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-126, 32.5], [-126, 42]],
  texas: [[-106.6, 32.0], [-103.0, 32.0], [-103.0, 36.5], [-100.0, 36.5], [-100.0, 34.56], [-94.04, 33.55], [-94.04, 29.7], [-92, 29], [-97.15, 25.4], [-97.15, 25.95], [-99.5, 27.5], [-101.4, 29.8], [-103.3, 29.0], [-104.5, 29.6], [-106.5, 31.8]],
  // grand Nord de la Nouvelle-Espagne (au-delà du Texas et de la cession de 1848)
  nordNE: [[-106.3, 42], [-102, 42], [-100, 37.8], [-100, 36.5], [-103, 36.5], [-103, 37], [-106.3, 39.2]]
};
const CENTRAL_AM = ['Guatemala', 'Belize', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica'];

// ---------- aides ----------
// première image disponible parmi names (chaîne ou liste) ; sinon fond de repli fb(t)
function has(names) { return [].concat(names).find(n => IMG[n]); }
function pic(names, t, t0, d, o = {}, fb) {
  const n = has(names);
  if (n) { photo(n, t, t0, d, o); if (o.top !== 0) topShade(o.top ?? .85, 640); shade(o.sb ?? 1250, o.sa ?? .92); return n; }
  if (fb) fb(t); else bgDark(t); return null;
}
function bgDark(t, col = GOC) { fill(NT); grid('#9fb4ff', 108, .03); glow(CX, 820, 760, rgba(col, .1)); }
function zone(pr, path, pts, col, a, o = {}) {
  if (a <= .01) return; X.save(); if (!o.water) { X.beginPath(); path(LAND); X.clip(); }
  X.fillStyle = rgba(col, (o.fa ?? .78) * a); X.shadowColor = rgba(col, a); X.shadowBlur = o.blur ?? 26; X.beginPath();
  pts.forEach((ll, i) => { const [x, y] = pr(ll); i ? X.lineTo(x, y) : X.moveTo(x, y); }); X.closePath(); X.fill();
  if (o.stroke) { X.strokeStyle = rgba(o.stroke, a); X.lineWidth = o.lw || 4; X.setLineDash(o.dash || []); X.stroke(); }
  X.restore();
}
// zone qui « pousse » depuis un point (révélation circulaire)
function growZone(pr, path, pts, col, p, from, o = {}) {
  if (p <= 0) return; const [cx, cy] = pr(from); X.save(); X.beginPath(); X.arc(cx, cy, eo(p) * (o.r || 1400), 0, 7); X.clip(); zone(pr, path, pts, col, 1, o); X.restore();
}
function growC(pr, path, names, col, p, from, o = {}) {
  if (p <= 0) return; const [cx, cy] = pr(from); X.save(); X.beginPath(); X.arc(cx, cy, eo(p) * (o.r || 1400), 0, 7); X.clip(); hiC(path, names, col, o.a ?? 1); X.restore();
}
function lake(pr, a = 1) { zone(pr, null, POLY.lake, '40,120,200', a, { water: true, fa: .85, blur: 30, stroke: '120,190,255', lw: 3 }); }
function city(pr, k, t, s, o = {}) { dot(pr, LL[k], t, o.col || GO, o.r || 12); if (s) lbl(pr, LL[k], s, Object.assign({ dy: o.dy ?? -50, size: o.size || 36 }, o)); }
// navires : petits triangles le long d'une route
function ships(pr, pts, p, n, col = '#fff') {
  for (let i = 0; i < n; i++) { const q = clamp(p * 1.3 - i * .03); if (q <= 0) continue; const ip = d3.geoInterpolate(pts[0], pts[1]), [x, y] = pr(ip(q * .92));
    const ox = (i % 4 - 1.5) * 22, oy = Math.floor(i / 4) * 22 - 22; X.save(); X.translate(x + ox, y + oy); X.fillStyle = col; X.shadowColor = col; X.shadowBlur = 12;
    X.beginPath(); X.moveTo(0, -16); X.lineTo(9, 8); X.lineTo(-9, 8); X.closePath(); X.fill(); X.fillRect(-12, 9, 24, 4); X.restore(); }
}
// drapeau mexicain dessiné (repli si l'image manque)
function flagDraw(t, t0, y = 900, w = 820) {
  const p = eo5(prog(t, t0, .5)), h = w * 4 / 7, x0 = CX - w / 2, wave = k => Math.sin(t * 3 + k * 6) * 10 * p;
  X.save(); X.globalAlpha = p; [MXG, '#f4f4f4', '#d21f35'].forEach((c, i) => { X.fillStyle = c; X.beginPath(); for (let k = 0; k <= 20; k++) { const xx = x0 + w * (i / 3 + k / 60); X.lineTo(xx, y - h / 2 + wave(i / 3 + k / 60)); } for (let k = 20; k >= 0; k--) { const xx = x0 + w * (i / 3 + k / 60); X.lineTo(xx, y + h / 2 + wave(i / 3 + k / 60)); } X.closePath(); X.fill(); });
  X.fillStyle = '#8a5a2b'; X.beginPath(); X.arc(CX, y + 10, h * .2, 0, 7); X.fill(); X.fillStyle = '#c99a3a'; X.beginPath(); X.ellipse(CX, y - 4, h * .14, h * .18, 0, 0, 7); X.fill(); X.restore();
}
// frise de la série (4 segments) ; n = partie courante
const PARTS = ['AVANT LES ESPAGNOLS', 'CONQUÊTE', 'INDÉPENDANCE', 'RÉVOLUTION'];
function seriesBar(t, t0, n, y = 1180, o = {}) {
  if (t < t0) return; const w = 220, gap = 16, tot = 4 * w + 3 * gap, x0 = CX - tot / 2;
  PARTS.forEach((s, i) => { const ti = t0 + i * .08, p = eo5(prog(t, ti, .35)); if (p <= 0) return; const cur = i + 1 === n, done = i + 1 < n, col = cur ? GO : done ? '#cfd6e4' : 'rgba(255,255,255,.28)';
    X.save(); X.globalAlpha = p; X.fillStyle = cur ? rgba(GOC, .95) : done ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.14)'; if (cur) { X.shadowColor = GO; X.shadowBlur = 24; }
    roundRect(x0 + i * (w + gap), y, w, 14, 7); X.fill(); X.restore();
    txt(`${i + 1}`, x0 + i * (w + gap) + w / 2, y - 34, { font: 'anton', size: 40, color: col, alpha: p });
    txt(s, x0 + i * (w + gap) + w / 2, y + 48, { font: 'mono', size: 19, color: col, ls: 1, alpha: p, maxW: w + 8 }); });
}
// carte « titre » commune aux 4 parties (section 2)
function titleScene(t, k, n, sub, bg) {
  bg(t); dim(.35); topShade(.6, 500); shade(1450, .85);
  pop(t, W(k, 'voici'), "L'HISTOIRE DU", CX, 640, SW({ size: 68 }));
  pop(t, W(k, 'mexique'), 'MEXIQUE', CX, 790, SWB({ size: 210, color: GO, sfx: 'impact' }));
  const tp = W(k, 'partie');
  if (t >= tp) badge(t, `PARTIE ${n} / 4`, { y: 950, a: eo5(prog(t, tp, .25)) });
  pop(t, tp + .45, sub, CX, 1050, SW({ size: 64, color: '#fff' }));
  seriesBar(t, tp, n, 1240);
}
// fin commune : question + bulle, puis abonnement
function ctaScene(t, k, bg, q1, q2, fromW, toW, hl) {
  bg(t); dim(.5); topShade(.9, 700);
  say(t, k, fromW, toW, CX, 440, { size: 72, upper: true, hl });
  bubble(t, W(k, 'dis-le-moi'), q1, q2, 1260, GO);
}

// légende discrète sous une image (source / nature de l'objet)
function cap(t, t0, s, y = 1395) { if (t < t0) return; txt(s, CX, y, { font: 'mono', size: 22, color: 'rgba(255,255,255,.62)', ls: 2, alpha: eo(prog(t, t0, .4)), maxW: 960 }); }
// silhouette humaine (échelle)
function person(x, yFoot, h, a = 1, col = 'rgba(255,255,255,.9)') {
  const u = h / 7.5; X.save(); X.globalAlpha *= a; X.fillStyle = col;
  X.beginPath(); X.arc(x, yFoot - h + u * .55, u * .55, 0, 7); X.fill();
  roundRect(x - u * .95, yFoot - h + u * 1.25, u * 1.9, u * 2.9, u * .5); X.fill();
  roundRect(x - u * .85, yFoot - h + u * 3.9, u * .75, u * 3.6, u * .3); X.fill(); roundRect(x + u * .1, yFoot - h + u * 3.9, u * .75, u * 3.6, u * .3); X.fill();
  roundRect(x - u * 1.45, yFoot - h + u * 1.4, u * .5, u * 2.6, u * .25); X.fill(); roundRect(x + u * .95, yFoot - h + u * 1.4, u * .5, u * 2.6, u * .25); X.fill(); X.restore();
}
// règle verticale graduée (hauteur en mètres)
function ruler(t, t0, x, yFoot, pxPerM, m, label, col = GO) {
  const p = eo(prog(t, t0, 1.1)); if (p <= 0) return; const top = yFoot - pxPerM * m * p;
  X.save(); X.strokeStyle = col; X.lineWidth = 6; X.shadowColor = col; X.shadowBlur = 16; X.beginPath(); X.moveTo(x, yFoot); X.lineTo(x, top); X.stroke();
  for (let k = 0; k <= Math.floor(m * p); k++) { const y = yFoot - k * pxPerM; X.beginPath(); X.moveTo(x - 22, y); X.lineTo(x + 22, y); X.stroke(); }
  X.beginPath(); X.moveTo(x - 34, top); X.lineTo(x + 34, top); X.stroke(); X.restore();
  txt(label, x, top - 50, Object.assign({ font: 'anton', size: 64, color: col, alpha: clamp(p * 2) }, SH));
}
// pyramide à degrés stylisée (repli quand la photo manque)
function pyramid(x, base, w, h, p, col = GOC, tiers = 5) {
  if (p <= 0) return; X.save(); const th = h / tiers;
  for (let i = 0; i < tiers; i++) { const q = clamp(p * tiers - i); if (q <= 0) break; const tw = w * (1 - i * .16), y = base - (i + q) * th;
    const g = X.createLinearGradient(0, y, 0, y + th); g.addColorStop(0, rgba(col, .95)); g.addColorStop(1, rgba(col, .55)); X.fillStyle = g; X.shadowColor = rgba(col, .6); X.shadowBlur = 30;
    X.beginPath(); X.moveTo(x - tw / 2, base - i * th); X.lineTo(x - tw / 2 + th * .35, y); X.lineTo(x + tw / 2 - th * .35, y); X.lineTo(x + tw / 2, base - i * th); X.closePath(); X.fill(); }
  const sw = w * .1, sp = clamp(p * 1.4 - .4); X.fillStyle = rgba('255,255,255', .25 * sp); X.fillRect(x - sw / 2, base - h * sp, sw, h * sp); X.restore();
}
// chiffres mayas : point = 1, barre = 5, coquille = 0
function mayaNum(n, x, y, s = 60, a = 1, col = '#fff') {
  X.save(); X.globalAlpha *= a; X.fillStyle = col; X.strokeStyle = col; X.lineWidth = s * .08;
  if (n === 0) { X.beginPath(); X.ellipse(x, y, s * .6, s * .32, 0, 0, 7); X.stroke(); X.beginPath(); X.moveTo(x - s * .45, y); X.quadraticCurveTo(x, y - s * .3, x + s * .45, y); X.stroke(); X.beginPath(); X.moveTo(x - s * .3, y + s * .12); X.lineTo(x + s * .3, y + s * .12); X.stroke(); X.restore(); return; }
  const bars = Math.floor(n / 5), dots = n % 5, bh = s * .18, gap = s * .1; let yy = y + (bars * (bh + gap) - (dots ? s * .3 : 0)) / 2;
  for (let i = 0; i < bars; i++) { roundRect(x - s * .6, yy - bh, s * 1.2, bh, bh / 2); X.fill(); yy -= bh + gap; }
  for (let i = 0; i < dots; i++) { X.beginPath(); X.arc(x + (i - (dots - 1) / 2) * s * .3, yy - s * .12, s * .11, 0, 7); X.fill(); }
  X.restore();
}
// dégradé coloré plein écran (ambiance)
function tint(c, a) { X.save(); X.globalCompositeOperation = 'multiply'; X.fillStyle = rgba(c, a); X.fillRect(0, 0, WD, HT); X.restore(); }

// point dans un polygone (lon/lat, plan)
function inPoly([x, y], P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }

// champ de points (1 point = N personnes) apparaissant progressivement
function dotsField(t, t0, d, n, col, x0, y0, w, h, r = 6, gap = 18, seed = 0) {
  if (t < t0) return; const cols = Math.floor(w / gap), p = prog(t, t0, d), shown = Math.floor(n * eo(p)); X.save(); X.fillStyle = col; X.shadowColor = col; X.shadowBlur = 8;
  for (let i = 0; i < shown; i++) { const c = i % cols, rr = Math.floor(i / cols), j = (H(i + seed) - .5) * 3; X.beginPath(); X.arc(x0 + c * gap + gap / 2 + j, y0 + rr * gap + gap / 2 + j, r, 0, 7); X.fill(); }
  X.restore();
}
// chaîne de traduction / schéma : nœuds reliés
function chain(t, t0, nodes, y, o = {}) {
  const n = nodes.length, w = o.w || 270, gap = (WD - 80 - n * w) / (n - 1);
  nodes.forEach(([s, sub, col], i) => { const ti = t0 + i * (o.st ?? .35), x = 40 + w / 2 + i * (w + gap); if (t < ti) return; const p = eo5(prog(t, ti, .3));
    X.save(); X.globalAlpha = p; X.fillStyle = 'rgba(6,8,12,.85)'; X.strokeStyle = col; X.lineWidth = 4; X.shadowColor = col; X.shadowBlur = 18; roundRect(x - w / 2, y - 60, w, 120, 22); X.fill(); X.stroke(); X.restore();
    txt(s, x, y - 14, { font: 'anton', size: 42, color: col, alpha: p, maxW: w - 20 }); txt(sub, x, y + 30, { font: 'mono', size: 20, color: '#cfd6e4', alpha: p, maxW: w - 20 });
    if (i < n - 1 && t > ti + .2) { const a = eo(prog(t, ti + .2, .3)), xa = x + w / 2 + 8, xb = x + w / 2 + gap - 8; X.save(); X.globalAlpha = a; X.strokeStyle = '#fff'; X.lineWidth = 4; X.beginPath(); X.moveTo(xa, y); X.lineTo(lerp(xa, xb, a), y); X.stroke(); X.restore(); } });
}

// Mexique de 1821 (sans l'Amérique centrale) et pertes de 1836-1848
function mex1821(pr, path, col, a, o = {}) { hiC(path, 'Mexico', col, a); zone(pr, path, POLY.texas, o.tx || col, a * (o.ta ?? 1)); zone(pr, path, POLY.cession, o.cs || col, a * (o.ca ?? 1)); zone(pr, path, POLY.nordNE, o.cs || col, a * (o.ca ?? 1)); }
const RAIL = [
  [[-99.13, 19.43], [-100.39, 20.59], [-101.68, 21.12], [-102.29, 21.88], [-102.58, 22.77], [-103.41, 25.54], [-106.08, 28.63], [-106.42, 31.69]],
  [[-99.13, 19.43], [-100.98, 22.15], [-101.0, 25.42], [-100.31, 25.67], [-99.5, 27.48]],
  [[-99.13, 19.43], [-98.2, 19.04], [-97.1, 18.85], [-96.13, 19.17]],
  [[-101.35, 20.67], [-103.35, 20.67]], [[-98.2, 19.04], [-96.73, 17.06]], [[-94.46, 18.14], [-95.2, 16.17]], [[-110.94, 31.33], [-110.96, 29.07], [-110.9, 27.92]]
];
function rails(pr, p, col = '#e9eef6') { RAIL.forEach((r, i) => { const q = clamp(p * 1.4 - i * .06); if (q > 0) { route(pr, r, q, col, 4, { head: false }); route(pr, r, q, 'rgba(0,0,0,.6)', 1.5, { head: false, dash: [6, 6] }); } }); }
