// ===== LE PAPE : 2000 ANS D'HISTOIRE EN 2 MINUTES =====
// Objets 3D (clés, tiare, anneau, coupole, cheminée) modélisés avec sculta → 3d/*.glb, rendus par three.js.
const END = w13('dis-le-moi') + 2.6; window.DUR = END + 4.35;
const NT = '#06080c', GO = '#e8c56a', GOC = '232,197,106', RD = '#ff3b4a', RDC = '220,45,55', BL = '#7fb0ff', BLC = '127,176,255', WH = '#f4efe4';
FX_GRAIN = .05; FX_VIGN = .42;

// ---------- aides ----------
function pic(name, t, t0, d, o = {}, fb) { if (IMG[name]) { photo(name, t, t0, d, o); if (o.top !== 0) topShade(o.top ?? .85, 640); shade(o.sb ?? 1250, .92); return true; } if (fb) fb(t); else bgDark(t); return false; }
function bgDark(t, col = GOC) { fill(NT); grid('#9fb4ff', 108, .03); glow(CX, 820, 760, rgba(col, .12)); }
// rayons de lumière derrière un objet
function rays(t, x, y, col = GOC, a = .18) { X.save(); X.translate(x, y); X.rotate(t * .08); for (let i = 0; i < 14; i++) { X.rotate(Math.PI / 7); X.fillStyle = rgba(col, a * (i % 2 ? .5 : 1)); X.beginPath(); X.moveTo(0, 0); X.lineTo(-60, -900); X.lineTo(60, -900); X.closePath(); X.fill(); } X.restore(); glow(x, y, 420, rgba(col, .25)); }
// objet 3D qui tourne, avec apparition
function obj(name, t, t0, x, y, size, o = {}) {
  const p = eo5(prog(t, t0, o.d ?? .5)), s = size * lerp(o.from ?? .6, 1, p);
  M3D.draw(name, x, y, s, Object.assign({ ry: (o.ry0 ?? 0) + (t - t0) * (o.spin ?? .7), rx: o.rx ?? .12, alpha: clamp(p * 2) }, o));
}
// fumée (noire ou blanche) qui monte de (x, y)
function smoke(t, t0, x, y, white, a = 1) {
  if (t < t0) return; const col = white ? '245,245,240' : '12,12,14';
  for (let i = 0; i < 46; i++) { if (t - t0 < H(i) * 2.2) continue; const k = ((t - t0 - H(i) * 2.2) * .45 + H(i + 3)) % 1, life = 1;
    const yy = y - k * 820, xx = x + Math.sin(k * 5 + i) * 50 * k + (H(i + 9) - .5) * 90 * k + k * 120, r = 50 + k * 220;
    glow(xx, yy, r, rgba(col, a * (white ? .6 : .85) * (1 - k) * life)); }
}
function sky(t) { const g = X.createLinearGradient(0, 0, 0, HT); g.addColorStop(0, '#3b4f72'); g.addColorStop(.55, '#1a2236'); g.addColorStop(1, '#07080c'); X.fillStyle = g; X.fillRect(0, 0, WD, HT); }
function nameCard(t, t0, s, sub, col = GOC) { bgDark(t, col); rays(t, CX, 800, col, .08); pop(t, t0, s, CX, 800, SWB({ size: 130, color: rgba(col), sfx: false })); if (sub) pop(t, t0, sub, CX, 930, SWM({ size: 40 })); }
const PS = [[12.25, 44.95], [12.6, 44.2], [13.55, 43.6], [13.9, 42.85], [13.6, 41.9], [13.0, 41.3], [12.2, 41.7], [11.75, 42.4], [11.95, 43.2], [11.55, 43.95], [11.35, 44.55]];
function zone(pr, path, pts, col, a) { if (a <= .01) return; X.save(); X.beginPath(); path(LAND); X.clip(); X.fillStyle = rgba(col, .78 * a); X.shadowColor = rgba(col, a); X.shadowBlur = 26; X.beginPath(); pts.forEach((ll, i) => { const [x, y] = pr(ll); i ? X.lineTo(x, y) : X.moveTo(x, y); }); X.closePath(); X.fill(); X.restore(); }
const LL = { rome: [12.49, 41.9], avignon: [4.81, 43.95], jerus: [35.2, 31.8] };

useHud([[w3('tout') - .05, 'I', 'LES ORIGINES'], [w5('au') - .05, 'II', 'LE PAPE-ROI'], [w8('comment') - .05, 'III', 'LE CONCLAVE'], [w11('en') - .05, 'IV', "AUJOURD'HUI"], [w13('et') - .05, '', '']], GO);

// ===== ACCROCHE (visible dès 0 s) =====
scene(0, w2('voici') - .05, t => {
  bgDark(t); rays(t, CX, 820);
  obj('keys', t, -1, CX, 860, 800, { spin: .55, ry0: -.6 });
  txt('LE PLUS PETIT PAYS DU MONDE', CX, 300, Object.assign({ font: 'anton', size: 84, color: '#fff', maxW: 980 }, SH));
  pop(t, -1, 'ET POURTANT…', CX, 410, SWM({ size: 46, color: GO, sfx: false }));
  const k = 1 + .12 * Math.max(0, 1 - Math.abs(t - w1('milliard')) / .3);
  pop(t, w1('milliard'), '1,4 MILLIARD', CX, 1250, SWB({ size: 150, color: GO, scale: k, sfx: 'impact' }));
  pop(t, w1('catholiques'), 'DE CATHOLIQUES', CX, 1370, SW({ size: 70 }));
});
scene(w2('voici') - .05, w3('tout') - .05, t => {
  pic('stpierre', t, w2('voici') - .05, 3, { z0: 1.1, z1: 1.18, filter: 'saturate(1) contrast(1.08) brightness(.6)' });
  pop(t, w2('voici'), "L'HISTOIRE DU", CX, 820, SW({ size: 70 }));
  pop(t, w2('pape'), 'PAPE', CX, 960, SWB({ size: 230, color: GO, sfx: 'impact' }));
  pop(t, w2('deux'), 'EN 2 MINUTES', CX, 1120, SWM({ size: 52 }));
});

// ===== I. LES ORIGINES =====
scene(w3('tout') - .05, w3('selon') - .05, t => {
  pic('pierre', t, w3('tout') - .05, 3.6, { z0: 1.05, z1: 1.14, py0: -.3, py1: -.2, filter: 'saturate(.9) contrast(1.1) brightness(.66)' });
  pop(t, w3('pierre'), 'PIERRE', CX, 330, SWB({ size: 170, color: GO }));
  pop(t, w3('pêcheur'), 'UN PÊCHEUR', CX, 1180, SW({ size: 90 }));
  pop(t, w3('galilée'), 'DE GALILÉE', CX, 1290, SWM({ size: 52, color: GO }));
});
scene(w3('selon') - .05, w3('pierre', 2) - .05, t => {
  bgDark(t); rays(t, CX, 820, GOC, .12 + .1 * prog(t, w3('clés'), .4));
  obj('keys', t, w3('selon') - .05, CX, 820, 860, { spin: .9 });
  pop(t, w3('tradition'), 'SELON LA TRADITION CHRÉTIENNE', CX, 330, SWM({ size: 40 }));
  pop(t, w3('clés'), 'LES CLÉS', CX, 1220, SWB({ size: 150, color: GO, sfx: 'bell' }));
  pop(t, w3('royaume'), 'DU ROYAUME DES CIEUX', CX, 1340, SW({ size: 66 }));
});
scene(w3('pierre', 2) - .05, w4('le') - .05, t => {
  pic('basilique', t, w3('pierre', 2) - .05, 5.4, { z0: 1.05, z1: 1.16, filter: 'saturate(1) contrast(1.08) brightness(.62)' });
  pop(t, w3('rome'), 'ROME', CX, 330, SWB({ size: 160, color: GO }));
  if (t > w3('vers')) dateTag(t, w3('vers'), 'VERS 64', { y: 470 });
  pop(t, w3('premier'), '1er ÉVÊQUE DE ROME', CX, 1290, SWB({ size: 92 }));
});
scene(w4('le') - .05, w5('au') - .05, t => {
  bgDark(t);
  const c = t < w4('depuis') - .05;
  if (c) {
    pop(t, w4('pape'), 'PAPE', CX, 520, SWB({ size: 200, color: '#fff' }));
    pop(t, w4('grec'), 'GREC', CX, 700, SWM({ size: 40, color: GO }));
    pop(t, w4('pappas'), 'ΠΑΠΠΑΣ', CX, 840, Object.assign({}, SH, { font: 'serif', size: 150, color: GO }));
    pop(t, w4('papa'), '= « PAPA »', CX, 1060, SWB({ size: 120, sfx: 'pop' }));
  } else {
    rays(t, CX, 780, GOC, .1); obj('tiara', t, w4('depuis') - .05, CX, 760, 640, { spin: .8 });
    counter(t, w4('deux'), 1.2, 1, 267, CX, 1230, { size: 220, color: GO });
    pop(t, w4('papes'), 'PAPES', CX, 1390, SW({ size: 80 }));
    pop(t, w4('depuis'), 'DEPUIS PIERRE', CX, 330, SW({ size: 72 }));
  }
});

// ===== II. LE PAPE-ROI =====
scene(w5('au') - .05, w5('pendant') - .05, t => {
  bgDark(t); rays(t, CX, 820);
  obj('tiara', t, w5('au') - .05, CX, 800, 820, { spin: .8 });
  if (t > w5('moyen')) dateTag(t, w5('moyen'), 'MOYEN ÂGE', { y: 330 });
  pop(t, w5('roi'), 'AUSSI UN ROI', CX, 1290, SWB({ size: 120, color: GO, sfx: 'impact' }));
});
scene(w5('pendant') - .05, w5('le', 2) - .05, t => {
  const z = eio(prog(t, w5('pendant'), 1.2)), pr = camL([12.5, 42.5, 2600, 900], [12.6, 42.9, 5200, 860], z), path = drawMap(pr);
  hiC(path, 'Italy', '90,100,120', .35);
  zone(pr, path, PS, GOC, prog(t, w5('états'), .5));
  if (t > w5('pendant')) { dot(pr, LL.rome, t, RD, 12); lbl(pr, LL.rome, 'ROME', { dx: -80, dy: 40, size: 40 }); }
  pop(t, w5('mille'), '+ DE 1 000 ANS', CX, 330, SWB({ size: 110, color: GO }));
  pop(t, w5('pontificaux'), 'LES ÉTATS PONTIFICAUX', CX, 1290, SWB({ size: 84 }));
}, { sfx: 'paper' });
scene(w5('le', 2) - .05, w6('en') - .05, t => {
  bgDark(t); rays(t, CX, 760, GOC, .1);
  card('charlemagne', t, w5('le', 2) - .05, CX, 470, 640, 640, GO, { z: 1.02, fy: .5, filter: 'contrast(1.1) brightness(.95)' });
  dateTag(t, w5('jour'), 'NOËL 800', { y: 330 });
  pop(t, w5('charlemagne'), 'CHARLEMAGNE', CX, 1230, SWB({ size: 120, color: GO }));
  pop(t, w5('empereur'), 'COURONNÉ EMPEREUR PAR LE PAPE', CX, 1345, SW({ size: 56 }));
});
scene(w6('en') - .05, w6('ils') - .05, t => {
  const pr = merc(8.6, 42.8, 3000, 900), path = drawMap(pr);
  hiC(path, 'France', BLC, .35 * prog(t, w6('avignon'), .3)); hiC(path, 'Italy', GOC, .35);
  route(pr, [LL.rome, [9.5, 41.6], [6.5, 43.1], LL.avignon], eio(prog(t, w6('quittent'), 1.2)), GO, 7);
  dot(pr, LL.rome, t, GO, 12); lbl(pr, LL.rome, 'ROME', { dy: 54, size: 40 });
  if (t > w6('avignon')) { dot(pr, LL.avignon, t, BL, 12); lbl(pr, LL.avignon, 'AVIGNON', { dy: -54, size: 46, color: BL }); }
  dateTag(t, w6('mille'), '1309');
  pop(t, w6('avignon'), 'CAP SUR AVIGNON', CX, 1290, SWB({ size: 100 }));
}, { sfx: 'paper' });
scene(w6('ils') - .05, w6('puis') - .05, t => {
  pic('avignon', t, w6('ils') - .05, 2.6, { z0: 1.06, z1: 1.14, filter: 'saturate(1) contrast(1.08) brightness(.66)' });
  pop(t, w6('ils'), 'LE PALAIS DES PAPES', CX, 330, SW({ size: 76 }));
  pop(t, w6('soixante-dix'), 'PRÈS DE 70 ANS', CX, 1290, SWB({ size: 110, color: GO }));
});
scene(w6('puis') - .05, w7('en') - .05, t => {
  pic('schisme', t, w6('puis') - .05, 4, { z0: 1.05, z1: 1.12, filter: 'saturate(.9) contrast(1.08) brightness(.42)' });
  pop(t, w6('grand'), 'LE GRAND SCHISME', CX, 330, SWB({ size: 110, color: RD, sfx: 'swords' }));
  [-1, 0, 1].forEach((k, i) => { const t0 = w6('trois') + i * .18; if (t > t0) obj('tiara', t, t0, CX + k * 320, 820, 400, { spin: .9 + i * .1, ry0: i, glow: 'rgba(255,59,74,.4)' }); });
  pop(t, w6('trois'), '3 PAPES RIVAUX', CX, 1180, SWB({ size: 120 }));
  pop(t, w6('même'), 'EN MÊME TEMPS', CX, 1300, SWM({ size: 50, color: GO }));
});
scene(w7('en') - .05, w7('il') - .05, t => {
  const pr = merc(12.6, 42.4, 3800, 900), path = drawMap(pr);
  const p = prog(t, w7("l'italie"), .5);
  hiC(path, 'Italy', '0,160,90', .55 * p); zone(pr, path, PS, GOC, 1 - p);
  dot(pr, LL.rome, t, RD, 14); lbl(pr, LL.rome, 'ROME', { dy: 54, size: 46 });
  dateTag(t, w7('mille'), '1870');
  pop(t, w7("l'italie"), "L'ITALIE PREND ROME", CX, 1180, SWB({ size: 96 }));
  stamp(t, w7('perd'), 'PLUS DE ROYAUME', CX, 1310, { color: RD, size: 70 });
}, { sfx: 'cannon', db: -2 });
scene(w7('il') - .05, w7('vatican') - .05, t => {
  pic('latran', t, w7('il') - .05, 3.6, { z0: 1.05, z1: 1.12, filter: 'grayscale(.6) sepia(.25) contrast(1.1) brightness(.62)' });
  dateTag(t, w7('mille'), '1929');
  pop(t, w7('accords'), 'LES ACCORDS DU LATRAN', CX, 1290, SWB({ size: 88, color: GO, sfx: 'paper' }));
});
scene(w7('vatican') - .05, w8('comment') - .05, t => {
  bgDark(t); rays(t, CX, 820);
  obj('dome', t, w7('vatican') - .05, CX, 730, 760, { spin: .45, rx: .18 });
  pop(t, w7('vatican'), 'LE VATICAN', CX, 330, SWB({ size: 140, color: GO, sfx: 'bell' }));
  counter(t, w7('quarante-quatre'), .8, 0, 44, CX, 1235, { size: 170, suf: ' HA', color: '#fff' });
  pop(t, w7('petit'), 'LE PLUS PETIT ÉTAT DU MONDE', CX, 1340, SW({ size: 62, color: GO }));
});

// ===== III. LE CONCLAVE =====
scene(w8('comment') - .05, w8("c'est") - .05, t => {
  pic('sixtine', t, w8('comment') - .05, 5.6, { z0: 1.05, z1: 1.15, filter: 'saturate(1) contrast(1.08) brightness(.55)' }, tt => { bgDark(tt, '200,40,50'); rays(tt, CX, 820, RDC, .08); });
  say(t, 's8', 'comment', 'pape', CX, 380, { size: 96, font: 'anton', upper: true, hl: ['pape'] });
  pop(t, w8('cardinaux'), 'LES CARDINAUX', CX, 1100, SWB({ size: 110, color: RD }));
  pop(t, w8('quatre-vingts'), '— DE 80 ANS —', CX, 1215, SWM({ size: 50 }));
  pop(t, w8('sixtine'), 'ENFERMÉS DANS LA CHAPELLE SIXTINE', CX, 1320, SW({ size: 56 }));
});
scene(w8("c'est") - .05, w9('il') - .05, t => {
  bgDark(t); rays(t, CX, 820, GOC, .1);
  obj('keys', t, w8("c'est") - .05, CX, 820, 640, { spin: 1.1 });
  pop(t, w8('conclave'), 'CONCLAVE', CX, 330, SWB({ size: 170, color: GO, sfx: 'impact' }));
  pop(t, w8('cum'), '« CUM CLAVE »', CX, 1200, Object.assign({}, SH, { font: 'serif', size: 110, color: '#fff' }));
  stamp(t, w8('fermé'), 'FERMÉ À CLÉ', CX, 1340, { color: GO, size: 70, sfx: 'click' });
});
scene(w9('il') - .05, w10('le') - .05, t => {
  sky(t);
  const white = t >= w9('blanche') - .1, black = t >= w9('noire') - .15;
  glow(CX, 600, 900, white ? 'rgba(255,240,200,.16)' : 'rgba(90,110,160,.12)');
  if (black && !white) smoke(t, w9('noire') - .15, CX + 8, 730, false);
  if (white) smoke(t, w9('blanche') - .1, CX + 8, 730, true);
  M3D.draw('chimney', CX, 1060, 900, { ry: -.5 + Math.sin(t * .4) * .15, rx: .08, exposure: 1.05, glow: 'rgba(0,0,0,0)' });
  pop(t, w9('deux'), '2/3 DES VOIX', CX, 330, SWB({ size: 120, color: GO, out: w9('fumée') - .1 }));
  pop(t, w9('brûlés'), 'BULLETINS BRÛLÉS', CX, 460, SW({ size: 62, out: w9('fumée') - .1, sfx: 'fire' }));
  if (black && !white) { pop(t, w9('noire'), 'FUMÉE NOIRE', CX, 300, SWB({ size: 120, color: '#9aa0aa' })); pop(t, w9('pas'), 'PAS DE PAPE', CX, 1420, SWB({ size: 92, color: RD })); }
  if (white) { pop(t, w9('blanche'), 'FUMÉE BLANCHE', CX, 300, SWB({ size: 120, color: '#fff' })); pop(t, w9('habemus'), 'HABEMUS PAPAM !', CX, 1420, SWB({ size: 104, color: GO, sfx: 'crowd' })); }
});

// ===== l'anneau, la Garde suisse =====
scene(w10('le') - .05, w10('et') - .05, t => {
  bgDark(t); rays(t, CX, 800);
  obj('ring', t, w10('le') - .05, CX, 740, 640, { spin: .9, rx: .5 });
  pop(t, w10("l'anneau"), "L'ANNEAU DU PÊCHEUR", CX, 330, SWB({ size: 100, color: GO }));
  stamp(t, w10('détruit'), 'DÉTRUIT', CX, 1225, { color: RD, size: 90 });
  pop(t, w10('pontificat'), 'À LA FIN DU PONTIFICAT', CX, 1350, SW({ size: 58 }));
});
scene(w10('et') - .05, w11('en') - .05, t => {
  pic('garde', t, w10('et') - .05, 5.4, { z0: 1.05, z1: 1.14, filter: 'saturate(1.05) contrast(1.08) brightness(.62)' }, tt => { bgDark(tt); card('vatican', tt, w10('et') - .05, CX, 560, 640, 640, GO, { z: 1.0, fy: .5, filter: 'none' }); });
  pop(t, w10('garde'), 'LA GARDE SUISSE', CX, 330, SWB({ size: 110, color: GO }));
  if (t > w10('mille')) dateTag(t, w10('mille'), 'DEPUIS 1506', { y: 470 });
  pop(t, w10('petites'), "L'UNE DES PLUS PETITES", CX, 1200, SW({ size: 64 }));
  pop(t, w10('armées'), 'ARMÉES DU MONDE', CX, 1310, SWB({ size: 96, color: GO }));
}, { sfx: 'drums', db: -6 });

// ===== IV. AUJOURD'HUI =====
scene(w11('en') - .05, w11('françois') - .05, t => {
  pic('benoit', t, w11('en') - .05, 7, { z0: 1.05, z1: 1.14, py0: -.3, py1: -.2, filter: 'saturate(.95) contrast(1.08) brightness(.64)' }, tt => { bgDark(tt); rays(tt, CX, 800, GOC, .08); obj('tiara', tt, w11('en') - .05, CX, 800, 560, { spin: .5 }); });
  dateTag(t, w11('deux'), '2013');
  pop(t, w11('benoît'), 'BENOÎT XVI', CX, 480, SWB({ size: 100, color: GO }));
  stamp(t, w11('renonce'), 'IL RENONCE', CX, 1150, { color: RD, size: 96, sfx: 'stamp' });
  pop(t, w11('première'), '1re FOIS DEPUIS ~600 ANS', CX, 1310, SWB({ size: 78 }));
});
scene(w11('françois') - .05, w12('le') - .05, t => {
  pic('francois', t, w11('françois') - .05, 3.4, { z0: 1.05, z1: 1.14, py0: -.3, py1: -.2, filter: 'saturate(.95) contrast(1.08) brightness(.66)' }, tt => { bgDark(tt); rays(tt, CX, 800, GOC, .1); obj('ring', tt, w11('françois') - .05, CX, 780, 560, { spin: .9, rx: .5 }); });
  pop(t, w11('françois'), 'FRANÇOIS', CX, 330, SWB({ size: 140, color: GO }));
  pop(t, w11('premier'), "1er PAPE VENU D'AMÉRIQUE", CX, 1220, SWB({ size: 80 }));
  tag(t, w11("d'amérique"), 'ARGENTINE', CX, 1330, '120,180,255', { size: 46 });
});
scene(w12('le') - .05, w12('robert') - .05, t => {
  sky(t); glow(CX, 600, 900, 'rgba(255,240,200,.16)');
  smoke(t, w12('le') - 1.2, CX + 8, 730, true);
  M3D.draw('chimney', CX, 1060, 900, { ry: -.5 + Math.sin(t * .4) * .15, rx: .08, exposure: 1.05, glow: 'rgba(0,0,0,0)' });
  dateTag(t, w12('huit'), '8 MAI 2025', { y: 330 });
  pop(t, w12('mort'), '† FRANÇOIS · 21 AVRIL 2025', CX, 470, SWM({ size: 38 }));
  pop(t, w12('blanche'), 'FUMÉE BLANCHE', CX, 1420, SWB({ size: 110, color: '#fff', sfx: 'crowd' }));
});
scene(w12('robert') - .05, w13('et') - .05, t => {
  bgDark(t); rays(t, CX, 780, GOC, .1); card(t < w12('devient') - .05 ? 'leon' : 'conclave25', t, t < w12('devient') - .05 ? w12('robert') - .05 : w12('devient') - .05, CX, 450, 680, 650, GO, { fy: .15, filter: 'contrast(1.05) brightness(.95)' });
  if (t < w12('devient') - .05) {
    pop(t, w12('robert'), 'ROBERT FRANCIS PREVOST', CX, 330, SWB({ size: 84 }));
    tag(t, w12('chicago'), 'NÉ À CHICAGO 🇺🇸', CX, 1210, BLC, { size: 52, ink: '#fff' });
    tag(t, w12('pérou'), 'MISSIONNAIRE AU PÉROU 🇵🇪', CX, 1325, RDC, { size: 52, ink: '#fff' });
  } else {
    pop(t, w12('léon'), 'LÉON XIV', CX, 330, SWB({ size: 190, color: GO, sfx: 'bell' }));
    pop(t, w12('premier'), '1er PAPE', CX, 1220, SWB({ size: 110 }));
    pop(t, w12('américain'), 'AMÉRICAIN', CX, 1345, SWB({ size: 120, color: GO, sfx: 'impact' }));
  }
});
scene(w13('et') - .05, END, t => {
  bgDark(t); rays(t, CX, 820, GOC, .1); obj('keys', t, w13('et') - .05, CX, 860, 560, { spin: .7 });
  say(t, 's13', 'et', 'renoncer', CX, 360, { size: 80, upper: true, hl: ['pape', 'renoncer'] });
  bubble(t, w13('dis-le-moi'), 'TU LE SAVAIS ?', 'DIS-LE EN COMMENTAIRE 💬', 1290, GO);
});
scene(END, DUR + 1, t => subscribeEnd(t, END, { acc: GO, footer: "L'HISTOIRE DU PAPE · L'ÉPOPÉE ANIMÉE" }), { sfx: false });

imp(w2('pape'), 10, null); imp(w5('roi'), 8, null); imp(w7('perd'), 10, null); imp(w11('renonce'), 12, null); imp(w12('américain'), 8, null);
