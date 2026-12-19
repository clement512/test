// ===== L'HISTOIRE DU PORTUGAL EN 5 MINUTES (≈ 4 min 32) =====
const END = w21('et', 2) - .05; window.DUR = END + 4.35;
const NT = '#06080c', GO = '#e8c56a', GOC = '232,197,106', RD = '#ff3b4a', RDC = '220,45,55', GR = '#2fd17a', GRC = '47,209,122', BL = '#5b8dff', BLC = '91,134,255', PK = '#ff7ab8', PKC = '255,122,184';
const LL = { lisbonne: [-9.14, 38.72], porto: [-8.61, 41.15], ceuta: [-5.32, 35.89], cap: [18.47, -34.36], calicut: [75.78, 11.25], goa: [73.83, 15.49], malacca: [102.25, 2.19], macao: [113.54, 22.19], nagasaki: [129.87, 32.75], brasil: [-39.06, -16.45], rio: [-43.2, -22.9], londres: [-0.12, 51.5], paris: [2.35, 48.85], luanda: [13.23, -8.84], maputo: [32.57, -25.97], ksar: [-5.9, 35.0] };
const EMPIRE = ['Brazil', 'Angola', 'Mozambique', 'Guinea-Bissau', 'Cabo Verde', 'São Tomé and Principe', 'Timor-Leste'];
const CAM = { world: [22, 4, 285, 960], iberia: [-5.5, 39.8, 3300, 900], pt: [-8.1, 39.6, 7200, 900], atl: [28, 4, 430, 880], euro: [-6, 46, 1500, 900] };
const cam = c => merc(c[0], c[1], c[2], c[3]);
FX_GRAIN = .05; FX_VIGN = .42;

// ---------- aides propres à cette vidéo ----------
function pic(name, t, t0, d, o = {}, fb) { if (IMG[name]) { photo(name, t, t0, d, o); if (o.top !== 0) topShade(o.top ?? .85, 640); shade(o.sb ?? 1250, .92); return true; } if (fb) fb(t); else { fill(NT); grid(); } return false; }
function clipY(pr, lat, f) { X.save(); X.beginPath(); X.rect(0, 0, WD, pr([0, lat])[1]); X.clip(); f(); X.restore(); }
function zone(pr, path, pts, col, a) { if (a <= .01) return; X.save(); X.beginPath(); path(LAND); X.clip(); X.fillStyle = rgba(col, .78 * a); X.shadowColor = rgba(col, a); X.shadowBlur = 26; X.beginPath(); pts.forEach((ll, i) => { const [x, y] = pr(ll); i ? X.lineTo(x, y) : X.moveTo(x, y); }); X.closePath(); X.fill(); X.restore(); }
function meridian(pr, lon, p, col) { const [x, y0] = pr([lon, 75]), y1 = lerp(y0, pr([lon, -60])[1], p); X.save(); X.strokeStyle = col; X.lineWidth = 6; X.setLineDash([22, 14]); X.shadowColor = col; X.shadowBlur = 18; X.beginPath(); X.moveTo(x, y0); X.lineTo(x, y1); X.stroke(); X.restore(); }
function fbPT(col = GOC, rings = 0, t0 = 0) { return t => { const pr = cam([-8.4, 39.4, 6200, 960]), path = drawMap(pr); hiC(path, 'Portugal', col, .9); dot(pr, LL.lisbonne, t, rings ? RD : GO, 14);
  if (rings) for (let i = 0; i < 4; i++) { const u = (t - t0) * .6 + i / 4; if (u < 0) continue; const k = u % 1, [x, y] = pr(LL.lisbonne); X.save(); X.strokeStyle = rgba(RDC, 1 - k); X.lineWidth = 6; X.beginPath(); X.arc(x, y, 30 + k * 520, 0, 7); X.stroke(); X.restore(); }
  lbl(pr, LL.lisbonne, 'LISBONNE', { dx: -40, dy: 64, size: 40 }); }; }
function bgDark(t, col = GOC) { fill(NT); grid('#9fb4ff', 108, .03); glow(CX, 820, 760, rgba(col, .1)); }
function mapEmpire(t, t0, o = {}) {
  const pr = cam(o.cam || CAM.world), path = drawMap(pr);
  hiC(path, 'Portugal', GOC, 1);
  EMPIRE.forEach((n, i) => hiC(path, n, o.col || GOC, (o.a ?? 1) * eo(prog(t, (o.t1 ?? t0) + i * .08, .4))));
  ['goa', 'malacca', 'macao', 'nagasaki'].forEach((k, i) => { if (t >= (o.t1 ?? t0) + .3 + i * .1) dot(pr, LL[k], t, o.col || GO, 11); });
  return [pr, path];
}

// ---------- chapitres ----------
useHud([[w3('au') - .05, 'I', 'LA NAISSANCE'], [w7('coincé') - .05, 'II', 'LES DÉCOUVERTES'], [w11('en') - .05, 'III', "L'EMPIRE"], [w13('en') - .05, 'IV', 'LES CHOCS'], [w17('en') - .05, 'V', 'DICTATURE ET LIBERTÉ'], [w20("aujourd'hui") - .05, '', '']], GO);

// ===== 0. ACCROCHE : carte + textes visibles dès la 1re image =====
scene(0, w2('voici') - .05, t => {
  const [pr] = mapEmpire(t, -1, { t1: -1 }); topShade(.9, 520); shade(1330, .9);
  dot(pr, LL.lisbonne, t, GO, 14); lbl(pr, LL.lisbonne, 'PORTUGAL', { dx: -20, dy: -60, size: 44, color: GO });
  txt("10 MILLIONS D'HABITANTS", CX, 300, Object.assign({ font: 'anton', size: 92, color: '#fff', maxW: 980 }, SH));
  pop(t, -1, 'DES COMPTOIRS SUR 4 CONTINENTS', CX, 410, SW({ size: 62, color: GO, sfx: false }));
  const k = 1 + .12 * Math.max(0, 1 - Math.abs(t - w1('six')) / .3);
  pop(t, w1('empire'), 'UN EMPIRE DE ~600 ANS', CX, 1290, SWB({ size: 110, color: GO, scale: k }));
});
scene(w2('voici') - .05, w3('au') - .05, t => {
  pic('belem', t, w2('voici') - .05, 3, { z0: 1.1, z1: 1.18, filter: 'saturate(1) contrast(1.08) brightness(.62)' }, tt => { const pr = cam(CAM.iberia), path = drawMap(pr); hiC(path, 'Portugal', GOC); });
  pop(t, w2('voici'), "L'HISTOIRE DU", CX, 820, SW({ size: 70 }));
  pop(t, w2('portugal'), 'PORTUGAL', CX, 960, SWB({ size: 200, color: GO, sfx: 'impact' }));
  pop(t, w2('cinq'), 'EN 5 MINUTES', CX, 1110, SWM({ size: 52, color: '#fff' }));
});

// ===== I. LA NAISSANCE =====
scene(w3('au') - .05, w4('en') - .05, t => {
  const z = eio(prog(t, w3('nord-ouest'), 1.4)), pr = camL(CAM.iberia, [-7.6, 40.8, 7000, 860], z), path = drawMap(pr);
  const NORTH = [[-10, 44.5], [4, 44.5], [4, 41.2], [0, 40.6], [-3, 40.3], [-6, 40.1], [-10, 39.6]], SOUTH = [[-10, 39.6], [-6, 40.1], [-3, 40.3], [0, 40.6], [4, 41.2], [4, 35], [-10, 35]];
  zone(pr, path, NORTH, BLC, .6 * prog(t, w3('chrétiens'), .4)); zone(pr, path, SOUTH, RDC, .55 * prog(t, w3('musulmans'), .4));
  const PC = [[-8.95, 41.95], [-8.1, 42.15], [-6.8, 41.95], [-6.9, 40.95], [-7.6, 40.2], [-8.95, 40.15]];
  zone(pr, path, PC, GOC, prog(t, w3('portucale'), .4));
  if (t > w3('portucale')) { dot(pr, LL.porto, t, GO, 10); lbl(pr, LL.porto, 'PORTO', { dx: -70, size: 34 }); }
  dateTag(t, w3('douzième'), 'XIIe SIÈCLE');
  pop(t, w3('péninsule'), 'LA PÉNINSULE IBÉRIQUE', CX, 1300, SWB({ size: 84, out: w3('chrétiens') - .05 }));
  tag(t, w3('chrétiens'), 'ROYAUMES CHRÉTIENS', CX, 1110, BLC, { size: 42, ink: '#fff' });
  tag(t, w3('musulmans'), 'AL-ANDALUS (MUSULMAN)', CX, 1200, RDC, { size: 42, ink: '#fff' });
  if (t > w3('nord-ouest') - .05) { dim(.0); }
  pop(t, w3('portucale'), 'LE COMTÉ DE PORTUCALE', CX, 1300, SWB({ size: 84, color: GO }));
});
scene(w4('en') - .05, w5('ses') - .05, t => {
  pic('afonso', t, w4('en') - .05, 7.6, { z0: 1.05, z1: 1.16, py0: -.3, py1: -.2, filter: 'saturate(.9) contrast(1.1) brightness(.66)' },
    tt => pic('guimaraes', tt, w4('en') - .05, 7.6, { z0: 1.05, z1: 1.15, filter: 'saturate(.9) contrast(1.08) brightness(.6)' }));
  dateTag(t, w4('mille'), '1139');
  pop(t, w4('alphonse'), 'ALPHONSE Ier HENRIQUES', CX, 1080, SW({ size: 78 }));
  stamp(t, w4('roi'), 'SE PROCLAME ROI', CX, 1200, { color: GO, size: 64, rot: -.05 });
  pop(t, w4('león'), '1143 : INDÉPENDANCE RECONNUE', CX, 1320, SW({ size: 64, color: GO }));
});
scene(w5('ses') - .05, w6('en') - .05, t => {
  const pr = cam(CAM.pt), path = drawMap(pr);
  const lat = t < w5('lisbonne') ? 39.8 : t < w5("l'algarve") ? 37.5 : 30;
  clipY(pr, lat, () => hiC(path, 'Portugal', GOC, 1));
  const pb = prog(t, w5('quatre-vingt-dix-sept'), 1);
  if (pb > 0) { X.save(); X.strokeStyle = '#fff'; X.lineWidth = 7; X.shadowColor = GO; X.shadowBlur = 26; X.globalAlpha = pb; X.beginPath(); path(BY.Portugal); X.stroke(); X.restore(); }
  if (t > w5('lisbonne')) { dot(pr, LL.lisbonne, t, RD, 12); lbl(pr, LL.lisbonne, 'LISBONNE · 1147', { dx: -40, dy: 60, size: 38 }); }
  if (t > w5("l'algarve")) lbl(pr, [-8.2, 37.15], 'ALGARVE · 1249', { dy: 40, size: 38, color: GO });
  pop(t, w5('sud'), 'CAP AU SUD', CX, 330, SWB({ size: 90 }));
  if (t > w5('quatre-vingt-dix-sept') - .05) dateTag(t, w5('quatre-vingt-dix-sept'), '1297 · FRONTIÈRE FIXÉE', { y: 470 });
  pop(t, w5('anciennes'), "L'UNE DES PLUS VIEILLES", CX, 1230, SW({ size: 66 }));
  pop(t, w5("d'europe"), "FRONTIÈRES D'EUROPE", CX, 1320, SWB({ size: 88, color: GO }));
});
scene(w6('en') - .05, w7('coincé') - .05, t => {
  const pr = cam(CAM.euro), path = drawMap(pr);
  hiC(path, 'Portugal', GOC, 1); hiC(path, 'United Kingdom', BLC, prog(t, w6("l'angleterre"), .4));
  route(pr, [LL.lisbonne, [-12, 45], LL.londres], eio(prog(t, w6("l'angleterre"), 1)), '#fff', 5, { dash: [16, 12], head: false });
  dateTag(t, w6('mille'), '1386 · TRAITÉ DE WINDSOR');
  pop(t, w6('ancienne'), 'LA PLUS VIEILLE ALLIANCE', CX, 1200, SWB({ size: 88, color: GO }));
  pop(t, w6('vigueur'), 'ENCORE EN VIGUEUR AUJOURD’HUI', CX, 1310, SW({ size: 58 }));
});

// ===== II. LES DÉCOUVERTES =====
scene(w7('coincé') - .05, w7('prince') - .05, t => {
  const pr = camL(CAM.iberia, [-6.5, 37.6, 2600, 820], eio(prog(t, w7('mille'), 1.2))), path = drawMap(pr);
  hiC(path, 'Spain', RDC, .45 * prog(t, w7("l'espagne"), .3)); hiC(path, 'Portugal', GOC, 1);
  if (t > w7("l'océan")) { X.save(); X.globalAlpha = .5 * prog(t, w7("l'océan"), .5); glow(pr([-14, 39])[0], pr([-14, 39])[1], 420, 'rgba(63,169,255,.55)'); X.restore(); }
  route(pr, [LL.lisbonne, [-8.5, 36.4], LL.ceuta], eio(prog(t, w7('prend'), .9)), GO, 7);
  if (t > w7('ceuta')) { dot(pr, LL.ceuta, t, RD, 12); lbl(pr, LL.ceuta, 'CEUTA', { dy: 60, size: 44 }); }
  pop(t, w7("l'espagne"), "ENTRE L'ESPAGNE", CX, 330, SW({ size: 70 }));
  pop(t, w7("l'océan"), "ET L'OCÉAN", CX, 430, SW({ size: 70, color: '#7fc4ff' }));
  if (t > w7('mille')) dateTag(t, w7('mille'), '1415 · PRISE DE CEUTA', { y: 1290 });
}, { sfx: 'waves', db: 2 });
scene(w7('prince') - .05, w8('en') - .05, t => {
  const ok = t < w7('à') - .05 ? pic('henri', t, w7('prince') - .05, 6, { z0: 1.06, z1: 1.16, py0: -.2, py1: -.1, filter: 'saturate(.95) contrast(1.08) brightness(.66)' })
    : pic('caravel', t, w7('à') - .05, 3.4, { z0: 1.08, z1: 1.18, filter: 'saturate(.95) contrast(1.08) brightness(.66)' }, tt => pic('henri', tt, w7('prince') - .05, 8, {}));
  pop(t, w7('henri'), 'HENRI', CX, 330, SWB({ size: 150, color: GO }));
  pop(t, w7('navigateur'), 'LE NAVIGATEUR', CX, 460, SWM({ size: 50 }));
  pop(t, w7('expéditions'), 'TOUJOURS PLUS LOIN', CX, 1150, SW({ size: 76 }));
  pop(t, w7('caravelle'), 'LA CARAVELLE', CX, 1290, SWB({ size: 110, color: GO, sfx: 'waves' }));
});
scene(w8('en') - .05, w9('en') - .05, t => {
  const pr = cam(CAM.atl), path = drawMap(pr); hiC(path, 'Portugal', GOC);
  const DIAS = [LL.lisbonne, [-17.5, 14], [6, -2], [11, -20], [17, -35.2], [22.1, -34.4]], GAMA = [LL.lisbonne, [-24, 14], [-26, -22], [16, -37], [33, -30], [40.7, -15], [40.1, -3.2], [60, 6], LL.calicut];
  route(pr, DIAS, eio(prog(t, w8('bartolomeu'), 2)), GO, 6);
  if (t > w8('pointe') && t < w8('première')) { dot(pr, LL.cap, t, GO, 11); lbl(pr, LL.cap, 'CAP DE BONNE-ESPÉRANCE', { dy: 56, size: 32 }); }
  route(pr, GAMA, eio(prog(t, w8('vasco'), 2.2)), '#fff', 6);
  if (t > w8("l'inde")) { dot(pr, LL.calicut, t, GO, 11); lbl(pr, LL.calicut, 'CALICUT (INDE)', { dy: -54, size: 36 }); }
  dateTag(t, w8('mille'), t < w8('dix') ? '1488 · BARTOLOMEU DIAS' : '1498 · VASCO DE GAMA', { y: 340 });
  pop(t, w8('première'), '1re ROUTE MARITIME', CX, 1210, SWB({ size: 90, color: GO }));
  pop(t, w8("l'europe"), 'EUROPE → ASIE', CX, 1320, SW({ size: 72 }));
}, { sfx: 'paper' });
scene(w9('en') - .05, w10('et') - .05, t => {
  const z = eio(prog(t, w9('tordesillas'), 1)), pr = camL([-22, -2, 640, 860], [-20, 12, 255, 900], z), path = drawMap(pr);
  hiC(path, 'Portugal', GOC);
  route(pr, [LL.lisbonne, [-24, 14], LL.brasil], eio(prog(t, w9('pedro'), 1.6)), GO, 6);
  hiC(path, 'Brazil', GOC, prog(t, w9('brésil'), .4) * (1 - .4 * z));
  if (t > w9('brésil') && z < .5) lbl(pr, [-48, -10], 'BRÉSIL', { size: 56 });
  if (z > 0) { const p = eio(prog(t, w9('ligne'), .8));
    X.save(); X.globalAlpha = .22 * p; X.fillStyle = RD; X.fillRect(0, 0, pr([-46.6, 0])[0], HT); X.fillStyle = GO; X.fillRect(pr([-46.6, 0])[0], 0, WD, HT); X.restore();
    meridian(pr, -46.6, eio(prog(t, w9('tordesillas'), 1.2)), '#fff');
    if (p > 0) { txt('ESPAGNE', pr([-46.6, 0])[0] - 110, 1130, Object.assign({ font: 'anton', size: 50, color: RD, alpha: p }, SH)); txt('PORTUGAL', pr([-46.6, 0])[0] + 140, 1130, Object.assign({ font: 'anton', size: 50, color: GO, alpha: p }, SH)); } }
  dateTag(t, w9('mille'), t < w9('six') ? '1500 · CABRAL' : '1494 · TRAITÉ DE TORDESILLAS', { y: 340 });
  pop(t, w9('monde'), 'LE MONDE PARTAGÉ EN DEUX', CX, 1290, SWB({ size: 84 }));
});
scene(w10('et') - .05, w11('en') - .05, t => {
  pic('magellan', t, w10('et') - .05, 8.6, { z0: 1.06, z1: 1.16, py0: -.2, py1: -.1, filter: 'saturate(.95) contrast(1.08) brightness(.64)' },
    tt => { const pr = cam(CAM.world), path = drawMap(pr); hiC(path, 'Portugal', GOC); });
  pop(t, w10('fernand'), 'FERNAND DE MAGELLAN', CX, 330, SWB({ size: 86, color: GO }));
  if (t > w10('mille')) dateTag(t, w10('mille'), '1519', { y: 470 });
  pop(t, w10('tour'), '1er TOUR DU MONDE', CX, 1180, SWB({ size: 100 }));
  stamp(t, w10("l'espagne"), "POUR L'ESPAGNE", CX, 1310, { color: RD, size: 66 });
});

// ===== III. L'EMPIRE =====
scene(w11('en') - .05, w11('lisbonne') - .05, t => {
  const [pr] = mapEmpire(t, w11('comptoirs'), { t1: w11('continents') });
  [['goa', 'GOA'], ['malacca', 'MALACCA'], ['macao', 'MACAO'], ['nagasaki', 'JAPON']].forEach(([k, s]) => { if (t > w11(k === 'nagasaki' ? 'japon' : k)) lbl(pr, LL[k], s, { dy: -46, size: 32, color: GO }); });
  pop(t, w11('quatre'), '4 CONTINENTS', CX, 330, SWB({ size: 120, color: GO }));
  pop(t, w11('décennies'), 'EN QUELQUES DÉCENNIES', CX, 1300, SWM({ size: 44 }));
}, { sfx: 'paper' });
scene(w11('lisbonne') - .05, w12('mais') - .05, t => {
  pic('jeronimos', t, w11('lisbonne') - .05, 3.8, { z0: 1.06, z1: 1.16, filter: 'saturate(1) contrast(1.08) brightness(.64)' }, tt => pic('lisboa', tt, w11('lisbonne') - .05, 3.8, {}, fbPT(GOC)));
  pop(t, w11('lisbonne'), 'LISBONNE', CX, 330, SWB({ size: 150, color: GO }));
  pop(t, w11('riches'), "L'UNE DES VILLES LES PLUS RICHES", CX, 1180, SW({ size: 62 }));
  pop(t, w11('épices'), 'GRÂCE AUX ÉPICES', CX, 1300, SWB({ size: 92, color: GO }));
});
scene(w12('mais') - .05, w13('en') - .05, t => {
  const pr = cam([-12, -5, 520, 820]), path = drawMap(pr, { bg: '#0b0607' }); dim(.25, '20,4,6');
  const p = prog(t, w12('déporté'), 2.5);
  [[[10, 5], [-38, -10]], [[13, -9], [-40, -15]], [[13, -9], [-43, -23]], [[3, 6], [-70, 15]], [[-15, 12], [-75, 25]]].forEach((r, i) => route(pr, r, eio(clamp(p * 1.4 - i * .12)), RD, 5, { dash: [14, 10] }));
  say(t, 's12', 'mais', 'sombre', CX, 330, { size: 78, color: '#fff', hl: ['sombre'], hlc: RD });
  pop(t, w12('moitié'), 'PRÈS DE LA MOITIÉ', CX, 1120, SWB({ size: 100, color: RD }));
  pop(t, w12('africains'), 'DES AFRICAINS DÉPORTÉS VERS LES AMÉRIQUES', CX, 1220, SW({ size: 46 }));
  pop(t, w12('millions'), 'DES MILLIONS DE PERSONNES', CX, 1310, SW({ size: 62, color: '#fff' }));
  if (t > w12('moitié')) txt('SOURCE : SLAVEVOYAGES.ORG (NAVIRES PORTUGAIS ET BRÉSILIENS)', CX, 1400, { font: 'mono', size: 20, color: 'rgba(255,255,255,.6)', ls: 2 });
}, { sfx: 'boom', db: 0 });

// ===== IV. LES CHOCS =====
scene(w13('en') - .05, w13('la', 2) - .05, t => {
  pic('sebastien', t, w13('en') - .05, 8, { z0: 1.06, z1: 1.16, py0: -.25, py1: -.15, filter: 'saturate(.9) contrast(1.1) brightness(.64)' },
    tt => { const pr = cam([-6.5, 37, 3000, 820]), path = drawMap(pr); hiC(path, 'Portugal', GOC); hiC(path, 'Morocco', RDC, .5); });
  dateTag(t, w13('mille'), '1578');
  pop(t, w13('sébastien'), 'LE ROI SÉBASTIEN', CX, 450, SWB({ size: 90, color: GO }));
  stamp(t, w13('disparaît'), 'DISPARU', CX, 1130, { color: RD, size: 90 });
  pop(t, w13("d'alcácer-quibir"), "BATAILLE D'ALCÁCER-QUIBIR (MAROC)", CX, 1300, SW({ size: 56 }));
}, { sfx: 'swords' });
scene(w13('la', 2) - .05, w14('le') - .05, t => {
  const pr = cam(CAM.iberia), path = drawMap(pr), back = prog(t, w13('reprendre'), .5);
  hiC(path, ['Spain', 'Portugal'], RDC, .55 * prog(t, w13("d'espagne"), .4) * (1 - back)); hiC(path, 'Spain', RDC, .55 * back); hiC(path, 'Portugal', GOC, back + (t < w13("d'espagne") ? 1 : 0));
  pop(t, w13('couronne'), "LA COURONNE PASSE À L'ESPAGNE", CX, 330, SW({ size: 64 }));
  if (t > w13('soixante')) dateTag(t, w13('soixante'), '1580 – 1640', { y: 470 });
  pop(t, w13('indépendance'), '60 ANS SOUS LA MÊME COURONNE', CX, 1200, SW({ size: 62, color: RD }));
  pop(t, w13('quarante'), '1640 : INDÉPENDANCE RETROUVÉE', CX, 1310, SWB({ size: 78, color: GO }));
});
scene(w14('le') - .05, w14('le', 2) - .05, t => {
  pic('seisme', t, w14('le') - .05, 9.8, { z0: 1.04, z1: 1.18, filter: 'grayscale(.4) sepia(.3) contrast(1.15) brightness(.6)' }, fbPT(RDC, 1, w14('séisme')));
  dateTag(t, w14('premier'), '1er NOVEMBRE 1755');
  tag(t, w14('séisme'), 'SÉISME', CX, 1000, RDC, { size: 56, ink: '#fff', sfx: 'rumble' });
  tag(t, w14('tsunami'), 'TSUNAMI', CX, 1100, BLC, { size: 56, ink: '#fff', sfx: false });
  tag(t, w14("d'incendies"), 'INCENDIES', CX, 1200, '255,140,40', { size: 56, sfx: false });
  pop(t, w14('dizaines'), 'DES DIZAINES DE MILLIERS DE MORTS', CX, 1320, SWB({ size: 70, color: RD }));
}, { sfx: 'rumble' });
scene(w14('le', 2) - .05, w15('en') - .05, t => {
  pic('pombal', t, w14('le', 2) - .05, 5.4, { z0: 1.06, z1: 1.16, py0: -.25, py1: -.15, filter: 'saturate(.9) contrast(1.08) brightness(.64)' }, fbPT(GOC));
  pop(t, w14('marquis'), 'LE MARQUIS DE POMBAL', CX, 330, SWB({ size: 88, color: GO }));
  pop(t, w14('reconstruit'), 'RECONSTRUIT LISBONNE', CX, 1180, SW({ size: 74 }));
  tag(t, w14('séismes'), 'BÂTIMENTS ANTISISMIQUES', CX, 1300, GOC, { size: 50 });
});
scene(w15('en') - .05, w16('appauvri') - .05, t => {
  const z = eio(prog(t, w15('famille'), 1.4)), pr = camL(CAM.euro, [-22, 12, 330, 860], z), path = drawMap(pr);
  hiC(path, 'France', BLC, .6 * prog(t, w15('napoléon'), .4)); hiC(path, 'Portugal', GOC);
  route(pr, [LL.paris, [-2.5, 43], [-7.5, 40.5]], eio(prog(t, w15('envahit'), .7)), BL, 7);
  route(pr, [LL.lisbonne, [-28, 10], LL.rio], eio(prog(t, w15("s'enfuit"), 1.4)), GO, 7);
  const ind = prog(t, w15('vingt-deux'), .5);
  hiC(path, 'Brazil', ind > 0 ? GRC : GOC, z * (t > w15('brésil') ? 1 : 0));
  if (t > w15('rio')) { dot(pr, LL.rio, t, GO, 12); lbl(pr, LL.rio, 'RIO DE JANEIRO', { dy: 56, size: 38 }); }
  dateTag(t, w15('mille'), t < w15('treize') ? '1807 · NAPOLÉON ENVAHIT' : t < w15('vingt-deux') ? '1808 – 1821' : '1822', { y: 340 });
  pop(t, w15("s'enfuit"), 'LA COUR FUIT AU BRÉSIL', CX, 450, SW({ size: 66, out: w15('capitale') }));
  pop(t, w15('capitale'), "RIO, CAPITALE DE L'EMPIRE", CX, 1200, SWB({ size: 80, color: GO, out: w15('vingt-deux') }));
  tag(t, w15('unique'), 'UN CAS UNIQUE EN EUROPE', CX, 1310, GOC, { size: 44 });
  pop(t, w15('indépendance'), 'BRÉSIL INDÉPENDANT', CX, 1200, SWB({ size: 90, color: GR }));
});
scene(w16('appauvri') - .05, w17('en') - .05, t => {
  const pr = cam([25, -14, 1150, 860]), path = drawMap(pr), pink = prog(t, w16('carte'), .5), lost = prog(t, w16('renoncer'), .5);
  hiC(path, ['Angola', 'Mozambique'], GOC, prog(t, w16("l'angola"), .4));
  hiC(path, ['Zambia', 'Zimbabwe', 'Malawi'], PKC, pink * (1 - lost)); hiC(path, ['Zambia', 'Zimbabwe', 'Malawi'], '200,60,70', .55 * lost);
  if (t > w16("l'angola")) lbl(pr, [17.5, -12.3], 'ANGOLA', { size: 44 });
  if (t > w16('mozambique')) lbl(pr, [36.5, -16], 'MOZAMBIQUE', { size: 40 });
  if (pink > 0 && lost < .5) lbl(pr, [27.5, -14], 'CARTE ROSE', { size: 54, color: PK });
  if (t > w16('mille')) dateTag(t, w16('mille'), '1890 · ULTIMATUM ANGLAIS', { y: 340 });
  pop(t, w16('relier'), "RELIER L'ATLANTIQUE À L'OCÉAN INDIEN", CX, 330, SW({ size: 52, out: w16('mille') - .1 }));
  stamp(t, w16('renoncer'), 'IL DOIT RENONCER', CX, 1220, { color: RD, size: 70 });
  pop(t, w16('humiliation'), 'UNE HUMILIATION', CX, 1330, SWB({ size: 86 }));
}, { sfx: 'paper' });

// ===== V. DICTATURE ET LIBERTÉ =====
scene(w17('en') - .05, w17('mais') - .05, t => {
  pic('republic', t, w17('en') - .05, 4.7, { z0: 1.06, z1: 1.16, filter: 'grayscale(.5) contrast(1.1) brightness(.62)' }, fbPT(GRC));
  dateTag(t, w17('mille'), '5 OCTOBRE 1910');
  stamp(t, w17('tombe'), 'FIN DE LA MONARCHIE', CX, 1150, { color: RD, size: 62 });
  pop(t, w17('république'), 'LA RÉPUBLIQUE', CX, 1300, SWB({ size: 110, color: GR }));
});
scene(w17('mais') - .05, w17('à', 1) - .05, t => {
  pic('salazar', t, w17('mais') - .05, 10.6, { z0: 1.06, z1: 1.18, py0: -.25, py1: -.15, filter: 'grayscale(.6) contrast(1.12) brightness(.6)' }, fbPT('110,110,120'));
  dateTag(t, w17('mille'), '1933');
  pop(t, w17('salazar'), 'SALAZAR', CX, 510, SWB({ size: 150, color: '#fff' }));
  pop(t, w17("l'estado"), '« ESTADO NOVO »', CX, 1060, SWS({ size: 80, color: GO }));
  stamp(t, w17('dictature'), 'DICTATURE', CX, 1180, { color: RD, size: 84 });
  pop(t, w17('quarante'), '1933 – 1974 : 41 ANS', CX, 1320, SW({ size: 66 }));
});
scene(w17('à', 1) - .05, w18('le') - .05, t => {
  const pr = cam([10, -6, 640, 840]), path = drawMap(pr); hiC(path, 'Portugal', GOC);
  hiC(path, 'Angola', RDC, prog(t, w17('angola'), .3)); hiC(path, 'Guinea-Bissau', RDC, prog(t, w17('guinée'), .3)); hiC(path, 'Mozambique', RDC, prog(t, w17('mozambique'), .3));
  if (t > w17('angola')) lbl(pr, [17.5, -12.3], 'ANGOLA', { size: 40 }); if (t > w17('guinée')) lbl(pr, [-15, 12], 'GUINÉE', { size: 34, dx: 90 }); if (t > w17('mozambique')) lbl(pr, [36.5, -16], 'MOZAMBIQUE', { size: 36 });
  dateTag(t, w17('mille', 3), '1961 – 1974');
  pop(t, w17('guerres'), 'GUERRES COLONIALES', CX, 1300, SWB({ size: 96, color: RD }));
}, { sfx: 'boom' });
scene(w18('le') - .05, w19('les') - .05, t => {
  pic('cravos', t, w18('le') - .05, 17.7, { z0: 1.04, z1: 1.2, filter: 'saturate(1.05) contrast(1.08) brightness(.62)' }, fbPT(RDC));
  dateTag(t, w18('vingt-cinq'), '25 AVRIL 1974');
  pop(t, w18('renversent'), 'LE RÉGIME EST RENVERSÉ', CX, 450, SW({ size: 70, out: w18('signal') - .1 }));
  pop(t, w18('signal'), 'LE SIGNAL : À LA RADIO', CX, 450, SWM({ size: 44, color: GO, sfx: 'radio', out: w18('la', 2) - .1 }));
  pop(t, w18('grândola'), '« GRÂNDOLA, VILA MORENA »', CX, 1000, SWS({ size: 72, color: '#fff', out: w18('la', 2) - .1 }));
  pop(t, w18('œillets'), 'DES ŒILLETS DANS LES FUSILS', CX, 1120, SW({ size: 68, color: RD }));
  pop(t, w18('révolution'), 'LA RÉVOLUTION DES ŒILLETS', CX, 1230, SWB({ size: 84, color: GO, sfx: 'crowd' }));
  tag(t, w18('victimes'), 'TRÈS PEU DE VICTIMES', CX, 1330, GRC, { size: 46 });
});
scene(w19('les') - .05, w20("aujourd'hui") - .05, t => {
  const zoom = eio(prog(t, w19('mille', 3), 1.4)), pr = camL([10, 5, 330, 860], [113.5, 22.2, 2600, 820], zoom), path = drawMap(pr);
  hiC(path, 'Portugal', GOC); const ind = prog(t, w19('soixante-quinze'), .5);
  hiC(path, ['Angola', 'Mozambique', 'Guinea-Bissau', 'Cabo Verde', 'São Tomé and Principe'], ind > 0 ? GRC : GOC, ind > 0 ? ind : 1);
  hiC(path, 'Macao', GOC, 1 - prog(t, w19('rend'), .5)); hiC(path, 'Macao', RDC, prog(t, w19('rend'), .5)); if (zoom > .8) lbl(pr, [113.55, 22.15], 'MACAO', { dy: 70, size: 50 });
  dateTag(t, w19('mille'), t < w19('le') ? '1975 · INDÉPENDANCES' : t < w19('et') ? '1986 · COMMUNAUTÉ EUROPÉENNE' : '1999 · MACAO → CHINE', { y: 340 });
  pop(t, w19('disparaît'), "FIN DE L'EMPIRE", CX, 1200, SWB({ size: 110, color: GO, sfx: 'bell' }));
  pop(t, w19('ceuta'), '1415 → 1999 : 584 ANS', CX, 1320, SW({ size: 66 }));
});

// ===== AUJOURD'HUI =====
scene(w20("aujourd'hui") - .05, w21('et') - .05, t => {
  if (t < w20('mais') - .05) { pic('lisboa', t, w20("aujourd'hui") - .05, 3.8, { z0: 1.06, z1: 1.14, filter: 'saturate(1.05) contrast(1.06) brightness(.66)' }, fbPT(GOC)); pop(t, w20('dix'), "10 MILLIONS D'HABITANTS", CX, 1290, SWB({ size: 90 })); return; }
  const pr = cam(CAM.world), path = drawMap(pr);
  hiC(path, ['Portugal', ...EMPIRE, 'Angola', 'Mozambique'], GRC, prog(t, w20('mais'), .5)); hiC(path, 'Macao', GRC, prog(t, w20('mais'), .5));
  topShade(.85, 560); shade(1330, .9);
  pop(t, w20('langue'), 'MAIS LE PORTUGAIS EST PARLÉ PAR', CX, 300, SW({ size: 52 }));
  pop(t, w20('deux'), '+ DE 250 MILLIONS', CX, 420, SWB({ size: 120, color: GR, sfx: 'impact' }));
  pop(t, w20('quatre'), 'DE PERSONNES SUR 4 CONTINENTS', CX, 1290, SW({ size: 60 }));
});
scene(w21('et') - .05, END, t => {
  mapEmpire(t, -1, { t1: -1 }); dim(.45); topShade(.9, 700);
  say(t, 's21', 'et', 'surpris', CX, 420, { size: 74, upper: true, hl: ['portugal', 'surpris'] });
  bubble(t, w21('dis-le-moi'), 'TOI, QUEL ÉPISODE ?', 'DIS-LE EN COMMENTAIRE 💬', 1260, GO);
});
scene(END, DUR + 1, t => subscribeEnd(t, END, { acc: GO, footer: "L'HISTOIRE DU PORTUGAL · L'ÉPOPÉE ANIMÉE" }), { sfx: false });

imp(w2('portugal'), 10, null); imp(w14('séisme'), 18, 'rumble'); imp(w13('disparaît'), 10, null); imp(w17('dictature'), 10, null); imp(w19('disparaît'), 8, null); imp(w1('six'), 8);
