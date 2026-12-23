// ===== LES PAYS QUI N'EXISTENT PLUS : LA TCHÉCOSLOVAQUIE — sortie prévue le 1er janvier 2027 (34 ans jour pour jour) =====
// Carte en relief : 3d/pays.glb (sculta, à partir des frontières ; voir tools/pays3d.js), pièces « tcheque » et « slovaque ».
const END = w11('épopée') + .75; window.DUR = END + 4.35;
const NT = '#06080c', GO = '#e8c56a', GOC = '232,197,106', RD = '#ff4656', RDC = '225,45,60', BL = '#6fa0ff', BLC = '70,120,240';
const AN = 2027, ilya = y => `IL Y A ${AN - 1 - y} ANS`   /* années révolues au 1er janvier 2027 (dates postérieures au 1er janvier) */;
FX_GRAIN = .05; FX_VIGN = .42;

// ---------- aides ----------
function bg(t, a = GOC, b = a) { fill(NT); grid('#9fb4ff', 108, .03); glow(260, 820, 720, rgba(a, .16)); glow(820, 820, 720, rgba(b, .16)); }
function pic(name, t, t0, d, o = {}, fb) { if (IMG[name]) { photo(name, t, t0, d, o); topShade(.88, 640); shade(1250, .92); return; } fb ? fb(t) : bg(t, BLC, RDC); }
// date de l'événement + anniversaire au 1er janvier 2027
function anniv(t, t0, date, y, o = {}) { dateTag(t, t0, date, { y: o.y ?? 320, size: o.size || 46 }); tag(t, t0 + .35, o.txt || ilya(y), CX, (o.y ?? 320) + 112, GOC, { size: 44, sfx: false }); }
// le pays en relief ; gap = écart entre les deux morceaux, z = moitié mise en avant
function pays(t, y, size, gap = 0, o = {}) {
  const sw = Math.sin(t * .7) * .16;
  const z = .72 / (1 + .2 * gap);
  M3D.draw('pays', CX, y, size / .72, { zoom: z, ry: sw + (o.ry || 0), rx: o.rx ?? .42, glow: 'rgba(150,180,255,.35)', alpha: o.alpha, exposure: o.exposure ?? 1.15,
    parts: { tcheque: { x: -gap, y: gap * .12, rz: gap * .05, z: o.zt || 0, hide: o.hideT }, slovaque: { x: gap, y: -gap * .25, rz: -gap * .09, z: o.zs || 0, hide: o.hideS } } });
}
// foule et bougies (17 novembre 1989)
function bougies(t) { fill('#0b0810'); glow(CX, 900, 800, 'rgba(255,160,60,.16)');
  for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { const k = r * 9 + i, s = .55 + r * .13, x = (i + .5 + (r % 2 ? .35 : -.1)) * 124 + (H(k) - .5) * 40, y = 560 + r * 112 + (H(k + 50) - .5) * 24 + Math.sin(t * 1.3 + k) * 4;
    X.fillStyle = `rgb(${16 + r * 3},${13 + r * 2},${24 + r * 3})`; X.beginPath(); X.arc(x, y, 34 * s, 0, 7); X.fill(); X.beginPath(); X.ellipse(x, y + 120 * s, 66 * s, 86 * s, 0, 0, 7); X.fill();
    if (H(k + 9) < .75) { const cx = x + 40 * s, cy = y + 30 * s, f = 1 + .15 * Math.sin(t * 13 + k * 3); glow(cx, cy, 90 * s * f, 'rgba(255,170,70,.55)'); X.fillStyle = '#efe6d2'; X.fillRect(cx - 4 * s, cy, 8 * s, 44 * s); X.fillStyle = '#ffe9a8'; X.beginPath(); X.ellipse(cx, cy - 12 * s, 6 * s, 15 * s * f, 0, 0, 7); X.fill(); } }
  topShade(.85, 560); shade(1250, .93); }
const crack = p => p < 1 ? eo5(p) : 1;
// drapeau tchèque / tchécoslovaque
function drapeau(x, y, w, t, a = 1) { const h = w * 2 / 3; X.save(); X.globalAlpha *= a; X.shadowColor = 'rgba(0,0,0,.6)'; X.shadowBlur = 40; X.fillStyle = '#fff'; X.fillRect(x - w / 2, y - h / 2, w, h); X.shadowBlur = 0;
  X.beginPath(); X.rect(x - w / 2, y - h / 2, w, h); X.clip(); X.fillStyle = '#d7141a'; X.fillRect(x - w / 2, y, w, h / 2); X.fillStyle = '#11457e'; X.beginPath(); X.moveTo(x - w / 2, y - h / 2); X.lineTo(x, y); X.lineTo(x - w / 2, y + h / 2); X.closePath(); X.fill();
  for (let i = 0; i < 6; i++) { const u = x - w / 2 + ((i / 6 + t * .16) % 1) * w * 1.3 - w * .15, g = X.createLinearGradient(u - 90, 0, u + 90, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.fillRect(u - 90, y - h / 2, 180, h); } X.restore(); }
const RUT = [[22.13, 48.41], [22.55, 49.09], [23.05, 49.05], [23.6, 48.72], [24.2, 48.55], [24.6, 48.2], [24.6, 47.95], [23.6, 47.99], [22.88, 47.95], [22.13, 48.41]];
function poly(pr, pts, col, a) { X.save(); X.fillStyle = rgba(col, a); X.beginPath(); pts.forEach((l, i) => { const [x, y] = pr(l); i ? X.lineTo(x, y) : X.moveTo(x, y); }); X.fill(); X.restore(); }
// Sudètes (schéma) : bande le long des frontières tchèques, hors frontière slovaque
const G2 = TOPO.objects.countries, isCz = g => g.properties.name === 'Czechia', isSk = g => g.properties.name === 'Slovakia';
const CZ_EXT = topojson.mesh(TOPO, G2, (a, b) => a !== b && (isCz(a) || isCz(b)) && !(isSk(a) || isSk(b)));
function sudetes(path, p) { if (p <= 0) return; X.save(); X.beginPath(); path(BY.Czechia); X.clip(); X.strokeStyle = rgba(RDC, .95 * p); X.lineWidth = 78 * p; X.lineJoin = 'round'; X.beginPath(); path(CZ_EXT); X.stroke(); X.restore(); }
const LL = { prague: [14.42, 50.08], brat: [17.11, 48.15], munich: [11.58, 48.14] };
const CAM = merc(17.6, 49.2, 5000, 830);
function carteCS(t, a = 1, c1 = BLC, c2 = RDC, pr = CAM) { const path = drawMap(pr); hiC(path, 'Czechia', c1, a); hiC(path, 'Slovakia', c2, a); return [pr, path]; }
// portrait encadré, ou grand nom si l'image manque
function portrait(key, t, t0, cx, y, w, h, col) { if (IMG[key] || COLLECT) card(key, t, t0, cx, y, w, h, col, { fy: .08, filter: 'contrast(1.05) brightness(.95)' }); }

useHud([[w3('le') - .05, 'I', 'LA NAISSANCE'], [w5('elle') - .05, 'II', 'LES CHARS'], [w6('puis') - .05, 'III', 'LA LIBERTÉ'], [w7('mais') - .05, 'IV', 'LE DIVORCE'], [w11('alors') - .05, '', '']], GO);

// ===== ACCROCHE =====
scene(0, w2('les') - .05, t => {
  bg(t, BLC, RDC); const p = crack(prog(t, w1('coupé'), .5)), g = lerp(.08, 1.25, p);
  pays(t, 800, 1060, g);
  txt('1er JANVIER 1993', CX, 290, Object.assign({ font: 'mono', size: 54, color: '#fff', ls: 6 }, SH));
  txt('IL Y A 34 ANS, JOUR POUR JOUR', CX, 400, Object.assign({ font: 'anton', size: 78, color: GO, maxW: 980 }, SH));
  pop(t, w1('coupé'), 'COUPÉ EN DEUX', CX, 1150, SWB({ size: 130, sfx: 'impact' }));
  pop(t, w1('sans'), 'SANS UNE GOUTTE DE SANG', CX, 1270, SW({ size: 72, color: GO }));
  stamp(t, w1('demander'), "NI L'AVIS DU PEUPLE", CX, 1400, { color: RD, size: 58, rot: -.03 });
});
scene(w2('les') - .05, w3('le') - .05, t => {
  bg(t); drapeau(CX, 760, 620, t);
  pop(t, w2('les'), "LES PAYS QUI N'EXISTENT PLUS", CX, 420, SW({ size: 66, color: GO }));
  pop(t, w2('tchécoslovaquie'), 'TCHÉCOSLOVAQUIE', CX, 1120, SWB({ size: 150, sfx: 'impact' }));
  pop(t, w2('tchécoslovaquie') + .3, '1918 – 1992', CX, 1240, SWM({ size: 50 }));
});

// ===== I. NAISSANCE =====
scene(w3('le') - .05, w3('tchèques') - .05, t => {
  const path = drawMap(merc(17.6, 47.4, 2500, 830)), p = prog(t, w3("l'autriche-hongrie"), .5);
  hiC(path, ['Austria', 'Hungary', 'Slovenia', 'Croatia', 'Bosnia and Herz.'], '120,110,90', .5 * (1 - .6 * p)); hiC(path, 'Czechia', BLC, .35 + .6 * p); hiC(path, 'Slovakia', RDC, .35 + .6 * p);
  anniv(t, w3('vingt-huit'), '28 OCTOBRE 1918', 1918);
  pop(t, w3('ruines'), "L'AUTRICHE-HONGRIE S'EFFONDRE", CX, 1290, SWB({ size: 78 }));
}, { sfx: 'paper' });
scene(w3('tchèques') - .05, w4('le') - .05, t => {
  bg(t, BLC, RDC); const j = eio(prog(t, w3('fondent'), .7));
  pays(t, 770, 1040, lerp(1.2, 0, j));
  tag(t, w3('tchèques'), 'TCHÈQUES', 300, 480, BLC, { size: 56, ink: '#fff' }); tag(t, w3('slovaques'), 'SLOVAQUES', 780, 480, RDC, { size: 56, ink: '#fff' });
  pop(t, w3('langues'), 'DEUX LANGUES TRÈS PROCHES', CX, 1160, SW({ size: 66, out: w3('fondent') - .1 }));
  pop(t, w3('état'), 'UN ÉTAT COMMUN', CX, 1200, SWB({ size: 130, color: GO, sfx: 'stamp' }));
});
scene(w4('le') - .05, w4('la', 2) - .05, t => {
  if (t < w4('laissent') - .05) { const mu = t < w4('la') - .05 || !IMG.munich ? 0 : 1; if (mu) { bg(t, BLC); card('munich', t, w4('la') - .05, CX, 490, 620, 610, BL, { z: 1.02, fy: .1, filter: 'contrast(1.05)' }); txt('CHAMBERLAIN ET DALADIER', CX, 1385, { font: 'mono', size: 26, color: 'rgba(255,255,255,.7)', ls: 3 }); } else ((tt => { const pr = merc(6, 49, 1500, 830), path = drawMap(pr); hiC(path, ['France', 'United Kingdom'], BLC, prog(tt, w4('france'), .4)); hiC(path, ['Germany', 'Italy'], RDC, .8); hiC(path, ['Czechia', 'Slovakia'], GOC, .9); dot(pr, LL.munich, tt, '#fff', 14); lbl(pr, LL.munich, 'MUNICH', { dx: -10, dy: 56, size: 42 }); })(t));
    pop(t, w4('munich'), 'ACCORDS DE MUNICH', CX, 1190, SWB({ size: 104 })); pop(t, w4('france'), 'FRANCE + ROYAUME-UNI', CX, 1310, SW({ size: 68, color: BL })); }
  else { const pr = merc(17.2, 49.3, 4700, 830), path = drawMap(pr); hiC(path, ['Czechia', 'Slovakia'], GOC, .7); poly(pr, RUT, GOC, .6); sudetes(path, prog(t, w4('sudètes') - .3, .5));
    pop(t, w4('hitler'), 'HITLER PREND', CX, 1140, SW({ size: 76 })); pop(t, w4('sudètes'), 'LES SUDÈTES', CX, 1270, SWB({ size: 130, color: RD, sfx: 'drums' }));
    txt('ZONE SCHÉMATIQUE · FRONTIÈRES ACTUELLES', CX, 1380, { font: 'mono', size: 22, color: 'rgba(255,255,255,.6)', ls: 2 }); }
  anniv(t, w4('trente'), '30 SEPTEMBRE 1938', 1938);
}, { sfx: 'drums', db: -6 });
scene(w4('la', 2) - .05, w5('elle') - .05, t => {
  bg(t, RDC); const d = eo5(prog(t, w4('démantelée'), .6)); pays(t, 760, 980, 1.3 * d, { exposure: lerp(1.1, .45, d), ry: d * .3 });
  if (t < w4('six') - .05) stamp(t, w4('invitée'), 'PAS INVITÉE', CX, 1220, { color: RD, size: 96 });
  if (t > w4('six')) anniv(t, w4('six'), '15 MARS 1939', 1939, { txt: 'IL Y A PRESQUE 88 ANS' });
  pop(t, w4('démantelée'), 'DÉMANTELÉE', CX, 1220, SWB({ size: 150, color: RD, sfx: 'boom' }));
});

// ===== II. LES CHARS =====
scene(w5('elle') - .05, w5('en', 2) - .05, t => {
  const [pr] = carteCS(t, prog(t, w5('renaît'), .5), GOC, GOC); if (t > w5('communistes')) { const p = prog(t, w5('prennent'), .8); X.save(); X.globalAlpha = .55 * p; X.fillStyle = '#7a0d14'; X.fillRect(0, 0, WD, HT); X.restore(); topShade(.8, 520); shade(1250, .85); }
  if (t < w5('communistes') - .1) dateTag(t, w5('mille'), '1945', {}); else anniv(t, w5('communistes') - .1, '25 FÉVRIER 1948', 1948, { txt: 'IL Y A PRESQUE 79 ANS' });
  pop(t, w5('renaît'), 'ELLE RENAÎT', CX, 1220, SWB({ size: 130, color: GO, out: w5('communistes') - .2 }));
  pop(t, w5('communistes'), 'LES COMMUNISTES', CX, 1180, SWB({ size: 118 })); pop(t, w5('pouvoir'), 'AU POUVOIR', CX, 1310, SWB({ size: 118, color: RD }));
});
scene(w5('en', 2) - .05, w5('dans') - .05, t => {
  if (IMG.dubcek) { bg(t, BLC, RDC); portrait('dubcek', t, w5('en', 2) - .05, CX, 420, 640, 640, GO); } else pic('prague', t, w5('en', 2) - .05, 5.5, { z0: 1.05, z1: 1.14, filter: 'saturate(.7) brightness(.6)' }, tt => { bg(tt, GOC); drapeau(CX, 760, 620, tt); });
  dateTag(t, w5('soixante-huit'), '1968', {});
  pop(t, w5('dubček'), 'ALEXANDER DUBČEK', CX, 1160, SWB({ size: 96, color: GO }));
  pop(t, w5('socialisme'), 'UN SOCIALISME', CX, 1270, SW({ size: 70 })); pop(t, w5('visage'), '« À VISAGE HUMAIN »', CX, 1360, SW({ size: 70 }));
});
scene(w5('dans') - .05, w6('puis') - .05, t => {
  if (IMG.chars && t > w5('écrasent') - .05) { bg(t, RDC); card('chars', t, w5('écrasent') - .05, CX, 520, 960, 580, RD, { z: 1.02, filter: 'contrast(1.05)' }); } else (tt => {
    const pr = merc(17.4, 50, 2700, 860), path = drawMap(pr); hiC(path, ['Czechia', 'Slovakia'], GOC, .8); [[[13.4, 52.5], LL.prague], [[19, 52.2], [17.2, 49.8]], [[19.04, 47.5], LL.brat], [[24, 49.8], [20.5, 48.9]]].forEach((r, i) => route(pr, r, eio(prog(tt, w5('chars') + i * .15, .9)), RD, 9)); })(t);
  anniv(t, w5('nuit'), '20-21 AOÛT 1968', 1968);
  pop(t, w5('chars'), 'LES CHARS DU PACTE DE VARSOVIE', CX, 1190, SW({ size: 66 }));
  pop(t, w5('printemps'), 'FIN DU PRINTEMPS DE PRAGUE', CX, 1310, SWB({ size: 84, color: RD, sfx: 'boom' }));
}, { sfx: 'rumble' });

// ===== III. LA LIBERTÉ =====
scene(w6('puis') - .05, w6('un') - .05, t => {
  pic('velours', t, w6('puis') - .05, 11, { z0: 1.05, z1: 1.2, filter: 'saturate(.95) contrast(1.08) brightness(.58)' }, bougies);
  if (IMG.velours && !COLLECT) txt('PHOTO : PRAGUE, 25 NOVEMBRE 1989', CX, 1420, { font: 'mono', size: 22, color: 'rgba(255,255,255,.65)', ls: 2 });
  anniv(t, w6('dix-sept'), '17 NOVEMBRE 1989', 1989);
  pop(t, w6('étudiants'), 'LES ÉTUDIANTS DANS LA RUE', CX, 1250, SWB({ size: 84, out: w6('régime') - .1 }));
  pop(t, w6('régime'), 'LE RÉGIME TOMBE', CX, 1220, SWB({ size: 116, out: w6("c'est") - .15 })); pop(t, w6('violence'), 'PRESQUE SANS VIOLENCE', CX, 1330, SW({ size: 60, color: GO, out: w6("c'est") - .15 }));
  pop(t, w6('révolution'), 'LA RÉVOLUTION', CX, 1190, SW({ size: 84 })); pop(t, w6('velours'), 'DE VELOURS', CX, 1310, SWB({ size: 140, color: '#ff7ab8', sfx: 'crowd' }));
}, { sfx: 'crowd', db: -4 });
scene(w6('un') - .05, w7('mais') - .05, t => {
  bg(t); if (IMG.havel) portrait('havel', t, w6('un') - .05, CX, 470, 600, 600, GO); else drapeau(CX, 740, 560, t);
  anniv(t, w6('devient'), '29 DÉCEMBRE 1989', 1989, { y: 290, size: 42 });
  pop(t, w6('dramaturge'), 'DRAMATURGE, PUIS PRISONNIER', CX, 1190, SW({ size: 64, out: w6('václav') - .1 })); pop(t, w6('président'), 'PUIS PRÉSIDENT', CX, 1310, SWB({ size: 110, out: w6('václav') - .1 }));
  pop(t, w6('václav'), 'VÁCLAV HAVEL', CX, 1220, SWB({ size: 140, color: GO }));
});

// ===== IV. LE DIVORCE =====
scene(w7('mais') - .05, w7('derrière') - .05, t => {
  bg(t, BLC, RDC);
  if (t < w7('disputent') - .05) pays(t, 800, 1000, .5 * eio(prog(t, w7('tchèques'), .7)));
  pop(t, w7('mais'), 'ENFIN LIBRES…', CX, 380, SW({ size: 80 }));
  if (t < w7('faut-il') - .05) { const p = eo5(prog(t, w7('un'), .25)); if (p > 0) { sfx(w7('un'), 'impact'); X.save(); X.fillStyle = RD; X.shadowColor = RD; X.shadowBlur = 50; X.fillRect(CX - 190 * p, 760, 380 * p, 90); X.restore(); }
    pop(t, w7('disputent'), 'ILS SE DISPUTENT', CX, 600, SWB({ size: 110 })); pop(t, w7('trait'), "UN TRAIT D'UNION !", CX, 1010, SWB({ size: 120, color: GO })); }
  else { pop(t, w7('tchécoslovaquie'), 'TCHÉCOSLOVAQUIE', CX, 640, SWB({ size: 130, color: BL })); pop(t, w7('ou'), 'OU', CX, 800, SWM({ size: 56, sfx: false }));
    if (t > w7('tchéco-tiret-slovaquie')) { const s = 130, a = measure('TCHÉCO', 'anton', s), b = measure('SLOVAQUIE', 'anton', s), h = 70, k = Math.min(1, 980 / (a + b + h)), x0 = CX - (a + b + h) * k / 2; const o = SWB({ size: s * k, align: 'left', sfx: false });
      pop(t, w7('tchéco-tiret-slovaquie'), 'TCHÉCO', x0, 960, Object.assign({}, o, { color: BL, slam: 1 })); pop(t, w7('tchéco-tiret-slovaquie') + .55, '-', x0 + a * k + 8, 960, Object.assign({}, o, { color: GO, sfx: 'stamp', slam: 2 })); pop(t, w7('tchéco-tiret-slovaquie') + .9, 'SLOVAQUIE', x0 + (a + h) * k, 960, Object.assign({}, o, { color: RD, slam: 1 })); }
    pop(t, w7('tchéco-tiret-slovaquie') + 1, '« LA GUERRE DU TRAIT D’UNION », 1990', CX, 1200, SWM({ size: 38 })); }
});
scene(w7('derrière') - .05, w8('en') - .05, t => {
  const [pr] = carteCS(t); dot(pr, LL.prague, t, '#fff', 14); dot(pr, LL.brat, t, '#fff', 14); lbl(pr, LL.prague, 'PRAGUE', { dy: -60, size: 54 }); lbl(pr, LL.brat, 'BRATISLAVA', { dy: 64, size: 54 });
  pop(t, w7('décide'), 'QUI DÉCIDE ?', CX, 380, SWB({ size: 130, color: GO }));
  tag(t, w7('prague'), 'PRAGUE ?', 300, 1230, BLC, { size: 70, ink: '#fff' }); tag(t, w7('bratislava'), 'BRATISLAVA ?', 760, 1230, RDC, { size: 60, ink: '#fff' });
}, { sfx: 'paper' });
scene(w8('en') - .05, w8('incapables') - .05, t => {
  bg(t, BLC, RDC); anniv(t, w8('juin'), 'JUIN 1992', 1992);
  const have = (IMG.klaus && IMG.meciar) || COLLECT;
  [['klaus', w8('václav'), 285, 'VÁCLAV KLAUS', 'CÔTÉ TCHÈQUE', BL, BLC], ['meciar', w8('vladimír'), 795, 'VLADIMÍR MEČIAR', 'CÔTÉ SLOVAQUE', RD, RDC]].forEach(([k, t0, x, n, s, c, cc], i) => {
    if (have) portrait(k, t, t0, x, 540, 440, 540, c); else if (t > t0) M3D.draw('pays', x, 800, 900, { zoom: .72, ry: Math.sin(t + i) * .2, rx: .35, parts: i ? { tcheque: { hide: true }, slovaque: { x: -2.4, y: 1.2 } } : { slovaque: { hide: true }, tcheque: { x: 1.85 } } });
    pop(t, t0, n, x, 1160, SW({ size: 66, color: c, maxW: 480 })); pop(t, t0 + .5, s, x, 1240, SWM({ size: 32, sfx: false })); });
  if (t < w8('václav') - .05) { pays(t, 780, 1000, 0); pop(t, w8('hommes'), 'DEUX HOMMES', CX, 1190, SWB({ size: 120, color: GO, out: w8('václav') - .2 })); }
  pop(t, w8('élections'), 'ILS GAGNENT LES ÉLECTIONS', CX, 1350, SW({ size: 60 }));
});
scene(w8('incapables') - .05, w8('dans') - .05, t => {
  pic('villa', t, w8('incapables') - .05, 4.2, { z0: 1.05, z1: 1.14, filter: 'saturate(.8) contrast(1.06) brightness(.55)' }, tt => { bg(tt, BLC, RDC); pays(tt, 760, 1000, .7 * eio(prog(tt, w8('négocient'), 1.6))); });
  pop(t, w8('incapables'), 'INCAPABLES DE GOUVERNER ENSEMBLE', CX, 380, SW({ size: 66 }));
  pop(t, w8('négocient'), 'ILS NÉGOCIENT', CX, 1170, SW({ size: 84 })); pop(t, w8('séparation'), 'LA SÉPARATION', CX, 1290, SWB({ size: 128, color: GO, sfx: 'paper' }));
  if (IMG.villa) txt('VILLA TUGENDHAT, BRNO : LIEU DES NÉGOCIATIONS', CX, 1390, { font: 'mono', size: 24, color: 'rgba(255,255,255,.75)', ls: 2 });
});
scene(w8('dans') - .05, w9('le') - .05, t => {
  bg(t, RDC); const n = 20;
  for (let i = 0; i < n * 5; i++) { const c = i % n, r = Math.floor(i / n), x = 110 + c * 45.3, y = 560 + r * 95, on = i / (n * 5) < prog(t, w8('sondages'), 1), no = t > w8('contre') && H(i * 3 + 1) < .62; X.save(); X.globalAlpha = on ? 1 : .12; X.fillStyle = no ? RD : '#aeb6c6'; X.beginPath(); X.arc(x, y, 11, 0, 7); X.fill(); X.beginPath(); X.ellipse(x, y + 36, 16, 23, 0, Math.PI, 0); X.fill(); X.restore(); }
  pop(t, w8('sondages'), 'DANS LES SONDAGES', CX, 400, SW({ size: 70 }));
  pop(t, w8('contre'), 'UNE MAJORITÉ EST CONTRE', CX, 1130, SWB({ size: 92, color: RD }));
  stamp(t, w8('référendum'), 'PAS DE RÉFÉRENDUM', CX, 1290, { color: '#fff', size: 80 });
  txt('ILLUSTRATION, PROPORTIONS INDICATIVES', CX, 1410, { font: 'mono', size: 22, color: 'rgba(255,255,255,.55)', ls: 2 });
});
// minuit
scene(w9('le') - .05, w9('on') - .05, t => {
  bg(t, BLC, RDC); const tm = w9('le', 3) - .1, after = t >= tm, p = crack(prog(t, w9('disparaît'), .5));
  pays(t, 830, 1040, 1.25 * p);
  if (!after) { dateTag(t, w9('trente'), '31 DÉCEMBRE 1992', {}); pop(t, w9('minuit') - .5, t < w9('minuit') + .25 ? '23:59' : '00:00', CX, 500, Object.assign(SWM({ size: 130, color: t < w9('minuit') + .25 ? '#fff' : GO, slam: 1, sfx: 'bell' }))); }
  else anniv(t, tm, '1er JANVIER 1993', 1993, { txt: 'IL Y A 34 ANS, JOUR POUR JOUR' });
  pop(t, w9('disparaît'), 'LE PAYS DISPARAÎT', CX, 1210, SWB({ size: 110, out: tm - .1, sfx: 'boom' }));
  if (t > w9('deux')) { tag(t, w9('deux'), 'RÉP. TCHÈQUE 🇨🇿', 290, 1220, BLC, { size: 52, ink: '#fff' }); tag(t, w9('deux') + .2, 'SLOVAQUIE 🇸🇰', 800, 1220, RDC, { size: 52, ink: '#fff' }); }
});
scene(w9('on') - .05, w9('le', 4) - .05, t => {
  bg(t, BLC, RDC); pop(t, w9('partage'), 'ON PARTAGE TOUT', CX, 390, SWB({ size: 104 })); pop(t, w9('deux', 2), '2 POUR 1', CX, 530, SWB({ size: 130, color: GO, sfx: 'coins' }));
  [['AVIONS', w9('avions')], ['CHARS', w9('chars')], ['OR', w9("l'or")]].forEach(([s, t0], i) => { if (t < t0) return; const p = eo5(prog(t, t0, .6)), y = 760 + i * 190, w = 900 * p; sfx(t0, 'pop');
    txt(s, 90, y - 44, Object.assign({ font: 'anton', size: 60, align: 'left', alpha: p }, SH)); X.save(); X.fillStyle = BL; X.fillRect(90, y, w * 2 / 3 - 6, 74); X.fillStyle = RD; X.fillRect(90 + w * 2 / 3 + 6, y, w / 3 - 6, 74); X.restore(); });
  if (t > w9('avions') + .5) { txt('TCHÈQUES 2/3', 390, 1270, { font: 'mono', size: 34, color: BL }); txt('SLOVAQUES 1/3', 840, 1270, { font: 'mono', size: 34, color: RD }); }
});
scene(w9('le', 4) - .05, w10('trente-quatre') - .05, t => {
  bg(t); drapeau(CX, 760, 700, t); pop(t, w9('drapeau'), 'LE DRAPEAU', CX, 390, SWB({ size: 120 }));
  if (t < w9('les', 3) - .1) stamp(t, w9('disparaître'), 'À SUPPRIMER', CX, 760, { color: '#111', size: 100 });
  pop(t, w9('les', 3), 'LES TCHÈQUES', CX, 1140, SW({ size: 84 })); pop(t, w9('gardé'), "L'ONT GARDÉ", CX, 1270, SWB({ size: 140, color: GO, sfx: 'impact' }));
});
scene(w10('trente-quatre') - .05, w10('on') - .05, t => {
  const pr = merc(13, 50.5, 1350, 850), path = drawMap(pr); hiC(path, ['France', 'Germany', 'Italy', 'Spain', 'Portugal', 'Belgium', 'Netherlands', 'Luxembourg', 'Austria', 'Hungary', 'Poland', 'Slovenia', 'Croatia', 'Romania', 'Bulgaria', 'Greece', 'Denmark', 'Sweden', 'Finland', 'Estonia', 'Latvia', 'Lithuania', 'Ireland'], '60,90,170', .5 * prog(t, w10("l'union"), .5));
  hiC(path, 'Czechia', BLC); hiC(path, 'Slovakia', RDC); topShade(.85, 560); shade(1250, .9);
  dateTag(t, w10('trente-quatre'), '1er JANVIER 2027', {});
  pop(t, w10("l'union"), 'DANS L’UE DEPUIS 2004', CX, 1190, SWB({ size: 92, color: GO })); pop(t, w10('librement'), 'ESPACE SCHENGEN DEPUIS 2007', CX, 1310, SW({ size: 62 }));
}, { sfx: 'paper' });
scene(w10('on') - .05, w11('alors') - .05, t => { bg(t, BLC, RDC); pays(t, 760, 1000, .55); pop(t, w10('divorce'), 'LE DIVORCE', CX, 1150, SWB({ size: 120 })); pop(t, w10('velours'), 'DE VELOURS', CX, 1290, SWB({ size: 140, color: '#ff7ab8', sfx: 'bell' })); });
scene(w11('alors') - .05, END, t => {
  bg(t, BLC, RDC); pays(t, 860, 900, .75);
  pop(t, w11('divorce'), 'DIVORCE RÉUSSI', CX, 370, SWB({ size: 116, color: GO })); pop(t, w11('ou'), 'OU', CX, 475, SWM({ size: 44 })); pop(t, w11('peuple'), 'PEUPLE PAS ÉCOUTÉ ?', CX, 580, SWB({ size: 104, color: RD }));
  bubble(t, w11('dis-le-moi'), 'TOI, TU EN PENSES QUOI ?', 'DIS-LE EN COMMENTAIRE 💬', 1270, '#a5741a');
});
scene(END, DUR + 1, t => subscribeEnd(t, END, { acc: GO, footer: "LES PAYS QUI N'EXISTENT PLUS · L'ÉPOPÉE ANIMÉE" }), { sfx: false });
imp(w1('coupé'), 14, null); imp(w5('chars'), 10, null); imp(w9('disparaît'), 16, null); imp(w4('démantelée'), 12, null);
