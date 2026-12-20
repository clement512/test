// ===== HISTOIRE DU MEXIQUE · PARTIE 4/4 : DE LA RÉVOLUTION À AUJOURD'HUI (≈ 2 min 47) =====
const END = w17('et') - .05; window.DUR = END + 4.35;
FX_GRAIN = .05; FX_VIGN = .42;
const US = '#5b8dff', USC = '91,141,255';
const TRI = ['#2fd17a', '#ffffff', '#ff3b4a'];

useHud([[w3('en') - .05, 'I', 'LA RÉVOLUTION'], [w9('en') - .05, 'II', 'LE MEXIQUE DU PRI'], [w13('le') - .05, 'III', 'LE MEXIQUE MODERNE'], [w17('quelle') - .05, '', '']], GO);

// frise d'années remplie (1929 → 2000)
function yearBar(t, t0, d, y, o = {}) {
  const n = 71, x0 = 90, w = 900, gw = w / n, q = eo(prog(t, t0, d)), k = Math.floor(n * q);
  for (let i = 0; i < n; i++) { const on = i < k; X.save(); X.fillStyle = on ? (o.col || GO) : 'rgba(255,255,255,.12)'; if (on) { X.shadowColor = o.col || GO; X.shadowBlur = 8; } X.fillRect(x0 + i * gw + 1, y - 34, gw - 3, 68); X.restore(); }
  txt('1929', x0, y + 74, { font: 'mono', size: 30, color: '#cfd6e4', align: 'left' }); txt('2000', x0 + w, y + 74, { font: 'mono', size: 30, color: '#cfd6e4', align: 'right' });
}
// foyers dans le Mexique (calculés une fois)
let _FP = null;
function firePts() { if (_FP) return _FP; _FP = []; for (let i = 0; _FP.length < 70 && i < 600; i++) { const ll = [lerp(-112, -91, H(i + 7)), lerp(16.5, 31, H(i + 13))]; if (BY.Mexico && d3.geoContains(BY.Mexico, ll)) _FP.push([ll, i]); } return _FP; }

// ===== 0. ACCROCHE =====
scene(0, w1('puis') - .05, t => {
  pic(['revsoldiers', 'villa', 'zapata_l'], t, 0, 3, { z0: 1.06, z1: 1.14, filter: 'grayscale(.25) contrast(1.12) brightness(.58)' }, tt => bgDark(tt, RDC));
  topShade(.85, 640); shade(1360, .85);
  dateTag(t, -1, 'MEXIQUE · 1910 – 1920', { sfx: false });
  txt('≈ 1 MILLION', CX, 520, SWB({ size: 150, color: RD }));
  txt('DE MORTS', CX, 650, SWB({ size: 96 }));
  pop(t, w1('révolution'), 'UNE RÉVOLUTION', CX, 1250, SW({ size: 70, sfx: false }));
}, { sfx: false });
scene(w1('puis') - .05, w2('voici') - .05, t => {
  bgDark(t, GOC);
  pop(t, w1('seul'), 'PUIS UN SEUL PARTI', CX, 420, SWB({ size: 92 }));
  pop(t, w1('pouvoir'), 'AU POUVOIR', CX, 530, SW({ size: 64, color: GO }));
  yearBar(t, w1('pendant') - .2, 1.2, 900);
  counter(t, w1('pendant') - .2, 1.2, 0, 71, CX, 1200, { suf: ' ANS', size: 170, color: GO });
});
scene(w2('voici') - .05, w3('en') - .05, t => titleScene(t, 's2', 4, "DE LA RÉVOLUTION À AUJOURD'HUI",
  tt => pic(['revsoldiers', 'villa', 'zapata_l'], tt, w2('voici') - .05, 4.4, { z0: 1.1, z1: 1.2, filter: 'grayscale(.3) contrast(1.1) brightness(.5)' },
    t2 => { const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', GOC, .9); })), { sfx: 'drums', db: -2 });

// ===== I. LA RÉVOLUTION =====
scene(w3('en') - .05, w4('madero') - .05, t => {
  const tb = w3('le') - .05, tc = w3('díaz', 2) - .05;
  if (t < tb) {
    pic(['madero'], t, w3('en') - .05, 6.2, { z0: 1.04, z1: 1.14, py0: -.3, py1: -.2, filter: 'grayscale(.2) contrast(1.1) brightness(.6)' }, tt => bgDark(tt));
    dateTag(t, w3('mille'), '20 NOVEMBRE 1910');
    pop(t, w3('francisco'), 'FRANCISCO MADERO', CX, 1110, SWB({ size: 100, color: GO }));
    pop(t, w3('riche'), 'UN RICHE PROPRIÉTAIRE', CX, 1220, SW({ size: 56, out: w3('appelle') - .1 }));
    pop(t, w3('appelle'), 'APPELLE À RENVERSER DÍAZ', CX, 1220, SWB({ size: 70, color: '#fff' }));
  } else if (t < tc) {
    const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', RDC, .18 + .2 * prog(t, tb, 1.5));
    for (const [ll, i] of firePts()) { const ti = tb + H(i) * 1.5; if (t < ti) continue;
      const [x, y] = pr(ll), a = eo(prog(t, ti, .3)), f = .7 + .3 * Math.sin(t * 9 + i); X.save(); X.globalAlpha = a * f; X.fillStyle = 'rgba(255,100,40,.95)'; X.shadowColor = '#ff5a28'; X.shadowBlur = 24; X.beginPath(); X.arc(x, y, 7 + 6 * H(i + 3), 0, 7); X.fill(); X.restore(); }
    topShade(.85, 520);
    pop(t, w3("s'embrase"), "LE PAYS S'EMBRASE", CX, 380, SWB({ size: 100, color: '#ff7a3a', sfx: 'fire' }));
  } else {
    const pr = mercR(-45, 33, 430, 900), path = drawMap(pr); hiC(path, 'Mexico', RDC, .6); hiC(path, 'France', '127,168,255', .5);
    route(pr, [LL.veracruz, [-40, 32], LL.paris], eio(prog(t, tc, 1.1)), '#fff', 6); city(pr, 'paris', t, 'PARIS', { dy: -50 });
    pop(t, w3("s'exile"), 'DÍAZ EN EXIL · MAI 1911', CX, 1250, SWB({ size: 76 }));
  }
});

scene(w4('madero') - .05, w5('alors') - .05, t => {
  const tb = w4('mais') - .05;
  if (t < tb) {
    pic(['madero'], t, w4('madero') - .05, 2, { z0: 1.1, z1: 1.16, py0: -.2, py1: -.2, filter: 'grayscale(.2) contrast(1.1) brightness(.6)' }, tt => bgDark(tt));
    pop(t, w4('président'), 'PRÉSIDENT · 1911', CX, 1180, SWB({ size: 100, color: GO }));
  } else {
    pic(['huerta', 'huerta_l'], t, tb, 4.6, { z0: 1.04, z1: 1.14, py0: -.3, py1: -.2, filter: 'grayscale(.3) contrast(1.12) brightness(.55)' }, tt => { bgDark(tt, RDC); card('madero', tt, tb, CX, 640, 420, 500, RD, { filter: 'grayscale(1) contrast(1.1) brightness(.75)' }); });
    dateTag(t, w4('mille'), 'FÉVRIER 1913');
    pop(t, w4('huerta'), 'LE GÉNÉRAL VICTORIANO HUERTA', CX, 1200, SWB({ size: 66, color: '#fff' }));
    stamp(t, w4('assassiner'), 'MADERO ASSASSINÉ', CX, 1330, { color: RD, size: 68, sfx: 'volley' });
  }
}, { sfx: 'paper' });

scene(w5('alors') - .05, w6('huerta') - .05, t => {
  const tb = w5('au') - .05, tc = w5('terre', 2) - .05;
  if (t < tb) {
    pic(['revsoldiers', 'villa'], t, w5('alors') - .05, 2.2, { z0: 1.12, z1: 1.2, filter: 'grayscale(.3) contrast(1.15) brightness(.55)' }, tt => bgDark(tt, RDC));
    pop(t, w5('déchaîne'), 'LA RÉVOLUTION SE DÉCHAÎNE', CX, 1220, SWB({ size: 80, color: RD, sfx: 'gunfire' }));
    return;
  }
  if (t < tc) {
    bgDark(t, GOC);
    const pr = cam([-102, 23.5, 1250, 1000]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .12);
    const n = prog(t, w5('nord') - .1, .5), s = prog(t, w5('sud') - .1, .5);
    hiC(path, 'Mexico', GOC, .15);
    [[n, 'chihuahua', RD], [s, 'morelos', GR]].forEach(([q, k, c]) => { if (q <= 0) return; const [x, y] = pr(LL[k]); X.save(); X.globalAlpha = q; const g = X.createRadialGradient(x, y, 0, x, y, 190); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.globalAlpha = .55 * q; X.beginPath(); X.arc(x, y, 190, 0, 7); X.fill(); X.restore(); city(pr, k, t, null, { col: c }); });
    card(has(['villa']) || 'villa', t, w5('pancho') - .05, 290, 260, 400, 470, RD, { fy: .15 });
    pop(t, w5('pancho'), 'PANCHO VILLA', 290, 790, SWB({ size: 64, color: RD }));
    pop(t, w5('bandit'), 'EX-BANDIT → GÉNÉRAL', 290, 860, SWM({ size: 28 }));
    card(has(['zapata', 'zapata_l']) || 'zapata', t, w5('emiliano') - .05, 790, 860, 400, 470, GR, { fy: .15 });
    pop(t, w5('emiliano'), 'EMILIANO ZAPATA', 790, 1390, SWB({ size: 60, color: GR }));
    pop(t, w5('nord'), 'AU NORD', 760, 330, SWM({ size: 40, color: RD }));
    pop(t, w5('sud'), 'AU SUD', 300, 1300, SWM({ size: 40, color: GR }));
    pop(t, w5('terre'), 'LA TERRE AUX PAYSANS', 300, 1370, SWM({ size: 28, color: '#fff' }));
  } else {
    pic(['zapata', 'zapata_l', 'entierro'], t, tc, 2.6, { z0: 1.06, z1: 1.14, py0: -.2, py1: -.1, filter: 'grayscale(.2) contrast(1.12) brightness(.5)' }, tt => bgDark(tt, GRC));
    pop(t, w5('terre', 2), 'TIERRA', CX, 1020, SWB({ size: 190, color: GO }));
    pop(t, w5('liberté'), 'Y LIBERTAD', CX, 1190, SWB({ size: 120 }));
    pop(t, w5('liberté') + .3, '« TERRE ET LIBERTÉ »', CX, 1320, SWS({ size: 56, sfx: false }));
  }
});

scene(w6('huerta') - .05, w7('en') - .05, t => {
  const tb = w6('mais') - .05, tc = w6('villa') - .05, td = w6('les', 2) - .05;
  if (t < tb) {
    pic(['revsoldiers', 'villa'], t, w6('huerta') - .05, 2.4, { z0: 1.16, z1: 1.22, filter: 'grayscale(.4) contrast(1.15) brightness(.5)' }, tt => bgDark(tt, RDC));
    stamp(t, w6('tombe'), 'HUERTA TOMBE · 1914', CX, 1150, { color: GO, size: 84 });
  } else if (t < tc) {
    bgDark(t, RDC);
    [['carranza', 'CARRANZA'], ['obregon', 'OBREGÓN'], ['villa', 'VILLA'], [has(['zapata', 'zapata_l']), 'ZAPATA']].forEach(([k, s], i) => { const x = i % 2 ? 790 : 290, y = i < 2 ? 360 : 880; card(k, t, w6('vainqueurs') + i * .1, x, y, 380, 360, i < 2 ? GO : RD); txt(s, x, y + 405, Object.assign({ font: 'anton', size: 44, color: i < 2 ? GO : RD, alpha: eo(prog(t, w6('vainqueurs') + i * .1, .3)) }, SH)); });
    if (t > w6('déchirent') - .05) { const a = eo(prog(t, w6('déchirent') - .05, .25)); X.save(); X.strokeStyle = RD; X.lineWidth = 10; X.shadowColor = RD; X.shadowBlur = 20; X.globalAlpha = a; X.beginPath(); X.moveTo(60, 830); X.lineTo(320, 805); X.lineTo(480, 850); X.lineTo(640, 800); X.lineTo(800, 845); X.lineTo(1020, 820); X.stroke(); X.restore(); }
    pop(t, w6('déchirent'), 'LES VAINQUEURS SE DÉCHIRENT', CX, 300, SWB({ size: 70, sfx: 'stamp' }));
  } else if (t < td) {
    const pr = cam([-106.5, 31.6, 5200, 900]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .35); hiC(path, 'United States of America', USC, .3);
    lbl(pr, [-108.5, 33.3], 'ÉTATS-UNIS', { size: 40, color: '#cfd6e4' }); lbl(pr, [-106.2, 30.2], 'MEXIQUE', { size: 40, color: '#cfd6e4' });
    route(pr, [[-107.5, 30.6], LL.columbus], eio(prog(t, w6('attaque') - .1, .6)), RD, 7); city(pr, 'columbus', t, 'COLUMBUS', { col: RD, dy: -54 });
    card(has(['columbus']) || 'columbus', t, w6('ville') - .05, CX, 980, 760, 300, RD);
    dateTag(t, w6('attaque'), '9 MARS 1916');
    pop(t, w6('américaine'), 'VILLA ATTAQUE UNE VILLE AMÉRICAINE', CX, 1350, SWB({ size: 56, sfx: 'gunfire' }));
  } else {
    pic(['pershing'], t, td, 3, { z0: 1.04, z1: 1.12, filter: 'grayscale(.2) contrast(1.1) brightness(.55)' }, tt => bgDark(tt, USC));
    pop(t, w6('armée'), 'EXPÉDITION PUNITIVE · 1916-1917', CX, 340, SWB({ size: 60, color: US }));
    pop(t, w6('traquer'), '≈ 10 000 SOLDATS AMÉRICAINS', CX, 450, SWM({ size: 38 }));
    stamp(t, w6('vain'), 'EN VAIN', CX, 1200, { color: GO, size: 110 });
  }
});

scene(w7('en') - .05, w8('mais') - .05, t => {
  pic(['constitution'], t, w7('en') - .05, 9.6, { mode: 'fit', fw: .7, cy: 900, z0: 1, z1: 1.06, filter: 'sepia(.25) contrast(1.05) brightness(.6)', bg: '#0b0d12' }, tt => {
    bgDark(tt, GOC); const a = eo(prog(tt, w7('constitution') - .2, .5)); X.save(); X.globalAlpha = a * .9; X.fillStyle = '#d9c9a0'; X.translate(CX, 900); X.rotate(-.03); roundRect(-290, -380, 580, 760, 10); X.fill(); X.fillStyle = 'rgba(60,40,20,.45)'; for (let i = 0; i < 18; i++) X.fillRect(-230, -300 + i * 38, 460 * (.6 + .4 * H(i)), 10); X.restore(); });
  dim(.25);
  dateTag(t, w7('mille'), '5 FÉVRIER 1917');
  pop(t, w7('constitution'), 'NOUVELLE CONSTITUTION', CX, 470, SWB({ size: 84, color: GO }));
  [['réforme', 'RÉFORME AGRAIRE'], ['journée', 'JOURNÉE DE 8 HEURES'], ['école', 'ÉCOLE LAÏQUE']].forEach(([w, s], i) => tag(t, w7(w), '✓ ' + s, CX, 800 + i * 120, '235,238,245', { size: 50 }));
  if (t > w7('toujours') - .05) tag(t, w7('toujours'), 'TOUJOURS EN VIGUEUR', CX, 1250, GRC, { size: 56, sfx: 'stamp' });
}, { sfx: 'paper' });

scene(w8('mais') - .05, w9('en') - .05, t => {
  bgDark(t, RDC);
  pop(t, w8('chefs'), 'PRESQUE TOUS LES CHEFS', CX, 300, SW({ size: 64 }));
  pop(t, w8('assassinés'), 'FINISSENT ASSASSINÉS', CX, 400, SWB({ size: 92, color: RD }));
  [[has(['zapata', 'zapata_l']), 'zapata', 'ZAPATA', '1919'], ['carranza', 'carranza', 'CARRANZA', '1920'], ['villa', 'villa', 'VILLA', '1923'], ['obregon', 'obregón', 'OBREGÓN', '1928']].forEach(([k, w, s, y], i) => {
    const x = i % 2 ? 790 : 290, yy = i < 2 ? 520 : 960, t0 = w8(w) - .1; card(k, t, t0, x, yy, 360, 330, '#cfd6e4', { filter: 'grayscale(1) contrast(1.1) brightness(.8)' });
    txt(s, x, yy + 380, Object.assign({ font: 'anton', size: 42, color: '#fff', alpha: eo(prog(t, t0, .3)) }, SH));
    stamp(t, t0 + .25, '† ' + y, x, yy + 285, { color: RD, size: 50, sfx: 'volley' }); });
});

// ===== II. LE MEXIQUE DU PRI =====
scene(w9('en') - .05, w10('en') - .05, t => {
  bgDark(t, GRC);
  dateTag(t, w9('mille'), '1929');
  pop(t, w9('parti'), 'NAISSANCE DU PARTI', CX, 470, SW({ size: 60 }));
  if (t > w9('pri') - .05) { const p = eo5(prog(t, w9('pri') - .05, .3)); sfx(w9('pri') - .05, 'stamp'); ['P', 'R', 'I'].forEach((c, i) => txt(c, CX - 230 + i * 230, 720, Object.assign({ font: 'anton', size: 260, color: TRI[i], alpha: p, scale: lerp(1.4, 1, p) }, SH))); }
  pop(t, w9('révolutionnaire'), 'PARTI RÉVOLUTIONNAIRE INSTITUTIONNEL', CX, 900, SWM({ size: 30, color: '#cfd6e4' }));
  cap(t, w9('deviendra'), "(D'ABORD PNR EN 1929, PUIS PRM, PUIS PRI EN 1946)", 960);
  yearBar(t, w9('gouverner') - .2, 2.4, 1130, { col: GR });
  counter(t, w9('soixante') - .2, .6, 0, 71, CX, 1330, { pre: 'AU POUVOIR ', suf: ' ANS', size: 84, color: GO });
});

scene(w10('en') - .05, w11('suivent') - .05, t => {
  const tb = w10('et') - .05, tc = w10('le', 3) - .05;
  if (t < tb) {
    pic(['petroleo', 'cardenas', 'cardenas_l'], t, w10('en') - .05, 5, { z0: 1.04, z1: 1.14, py0: -.2, py1: -.1, filter: 'saturate(.9) contrast(1.1) brightness(.55)' }, tt => { bgDark(tt, GOC); { const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', GOC, .25); dim(.3); } const a = eo(prog(tt, w10('nationalise') - .1, .4)); X.save(); X.globalAlpha = a; X.fillStyle = '#111'; X.shadowColor = GO; X.shadowBlur = 40; X.beginPath(); X.moveTo(CX, 620); X.bezierCurveTo(CX + 170, 860, CX + 170, 1020, CX, 1020); X.bezierCurveTo(CX - 170, 1020, CX - 170, 860, CX, 620); X.fill(); X.restore(); });
    dateTag(t, w10('mille'), '18 MARS 1938');
    pop(t, w10('lázaro'), 'LÁZARO CÁRDENAS', CX, 470, SWB({ size: 96, color: GO }));
    pop(t, w10('nationalise'), 'NATIONALISE LE PÉTROLE', CX, 1200, SWB({ size: 82, sfx: 'stamp' }));
  } else if (t < tc) {
    bgDark(t, GRC);
    dotsField(t, w10('distribue'), 1.6, 180, GR, 150, 640, 780, 420, 9, 39, 4);
    counter(t, w10('millions') - .1, 1.2, 0, 18, CX, 470, { pre: '≈ ', suf: ' MILLIONS', size: 110, color: GR });
    pop(t, w10("d'hectares"), "D'HECTARES DISTRIBUÉS", CX, 1180, SW({ size: 64 }));
    pop(t, w10('paysans'), 'AUX PAYSANS (EJIDOS)', CX, 1280, SWM({ size: 38, color: GR }));
  } else {
    const pr = mercR(-50, 32, 520, 860), path = drawMap(pr); hiC(path, 'Mexico', GOC, .7); hiC(path, 'Spain', RDC, .55);
    route(pr, [[-3.7, 40.4], [-40, 33], LL.veracruz], eio(prog(t, w10('réfugiés') - .2, 1.1)), RD, 7);
    pop(t, w10('accueille'), 'LE MEXIQUE ACCUEILLE', CX, 330, SW({ size: 64 }));
    pop(t, w10('réfugiés'), 'DES RÉPUBLICAINS ESPAGNOLS', CX, 430, SWB({ size: 70, color: RD }));
    tag(t, w10('trotski'), 'ET MÊME LÉON TROTSKI · 1937', CX, 1270, GOC, { size: 50 });
  }
});

scene(w11('suivent') - .05, w12('en') - .05, t => {
  const tb = w11('mais') - .05, tc = w11("l'armée") - .05;
  if (t < tb) {
    bgDark(t, GRC);
    const x0 = 130, x1 = 950, y0 = 1180, y1 = 640, p = eo(prog(t, w11('décennies') - .1, 2.2)), pts = [];
    for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push([lerp(x0, x1, u), y0 - (y0 - y1) * (Math.pow(1.065, u * 30) - 1) / (Math.pow(1.065, 30) - 1) + Math.sin(i * 1.7) * 6]); }
    X.save(); X.strokeStyle = 'rgba(255,255,255,.25)'; X.lineWidth = 3; X.beginPath(); X.moveTo(x0, y1 - 40); X.lineTo(x0, y0); X.lineTo(x1 + 20, y0); X.stroke();
    X.strokeStyle = GR; X.lineWidth = 9; X.shadowColor = GR; X.shadowBlur = 20; X.beginPath(); pts.forEach(([x, y], i) => { if (i / 60 <= p) i ? X.lineTo(x, y) : X.moveTo(x, y); }); X.stroke(); X.restore();
    txt('1940', x0, y0 + 50, { font: 'mono', size: 30, color: '#cfd6e4' }); txt('1970', x1, y0 + 50, { font: 'mono', size: 30, color: '#cfd6e4' });
    pop(t, w11('croissance'), 'FORTE CROISSANCE', CX, 330, SWB({ size: 84 }));
    pop(t, w11('miracle'), '« LE MIRACLE MEXICAIN »', CX, 450, SWS({ size: 70, color: GR }));
    cap(t, w11('miracle'), '≈ 6 % DE CROISSANCE PAR AN EN MOYENNE', 1330);
  } else if (t < tc) {
    pic(['olymp'], t, tb, 4.8, { z0: 1.04, z1: 1.12, filter: 'saturate(.9) contrast(1.08) brightness(.5)' }, tt => { bgDark(tt);
      const a = eo(prog(tt, tb + .2, .5)); txt('J–10', CX, 820, Object.assign({ font: 'anton', size: 280, color: GO, alpha: a, scale: lerp(1.2, 1, a) }, SH));
      txt("AVANT L'OUVERTURE DES JEUX", CX, 1000, { font: 'mono', size: 36, color: '#cfd6e4', ls: 4, alpha: a }); });
    dateTag(t, w11('deux'), '2 OCTOBRE 1968');
    pop(t, w11('jours'), '10 JOURS AVANT LES JO DE MEXICO', CX, 1250, SWB({ size: 62 }));
  } else {
    pic(['tlatelolco'], t, tc, 7.6, { z0: 1.04, z1: 1.14, filter: 'grayscale(.6) contrast(1.15) brightness(.5)' }, tt => { bgDark(tt, RDC); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = 70 + i * 118 + (r % 2) * 59 + (H(i + r * 9) - .5) * 30, h = 150 + r * 34; person(x, 820 + r * 70, h, .12 + r * .1, 'rgba(255,255,255,.85)'); } });
    tint(RDC, .25 * prog(t, tc, .5));
    pop(t, w11('tire'), "L'ARMÉE TIRE SUR DES ÉTUDIANTS", CX, 360, SWB({ size: 66, sfx: 'gunfire' }));
    stamp(t, w11('tlatelolco'), 'TLATELOLCO', CX, 600, { color: RD, size: 110 });
    pop(t, w11('dizaines'), 'DES DIZAINES…', CX, 1050, SW({ size: 70, out: w11('peut-être') - .1 }));
    pop(t, w11('peut-être'), 'PEUT-ÊTRE DES CENTAINES DE MORTS', CX, 1050, SWB({ size: 64 }));
    pop(t, w11('bilan'), 'BILAN TOUJOURS INCONNU', CX, 1200, SWM({ size: 44, color: GO }));
  }
});

scene(w12('en') - .05, w13('le') - .05, t => {
  const tb = w12('il') - .05;
  if (t < tb) {
    const s = 1 - prog(t, w12('séisme') + .8, 1.2), sh = t > w12('séisme') - .05 ? 26 * s : 0;
    X.save(); X.translate((H(Math.floor(t * 30)) - .5) * sh, (H(Math.floor(t * 30) + 9) - .5) * sh);
    pic(['quake85'], t, w12('en') - .05, 6.3, { z0: 1.06, z1: 1.14, filter: 'grayscale(.5) contrast(1.15) brightness(.55)' }, tt => { bgDark(tt, RDC);
      const t0 = w12('séisme') - .1, xs = 1080 * clamp(.15 + (tt - w12('en')) / 3.2); X.save(); X.strokeStyle = RD; X.lineWidth = 4; X.shadowColor = RD; X.shadowBlur = 12; X.beginPath();
      for (let x = 0; x <= xs; x += 4) { const tx = w12('en') + (x / 1080 - .15) * 3.2, amp = tx < t0 ? 6 : 230 * Math.exp(-(tx - t0) * 1.1), y = 820 + Math.sin(x * .37) * amp * (H(Math.floor(x / 4)) - .2); x ? X.lineTo(x, y) : X.moveTo(x, y); } X.stroke(); X.restore(); });
    X.restore();
    dateTag(t, w12('mille'), '19 SEPTEMBRE 1985', { sfx: 'rumble' });
    pop(t, w12('séisme'), 'SÉISME À MEXICO', CX, 1130, SWB({ size: 100, color: RD, sfx: 'boom' }));
    pop(t, w12('milliers'), 'DES MILLIERS DE MORTS', CX, 1260, SW({ size: 64 }));
  } else {
    bgDark(t, RDC);
    pop(t, w12('frappé'), 'TOUJOURS UN 19 SEPTEMBRE', CX, 330, SWB({ size: 74, color: GO }));
    [['dix-neuf', '1985', 'M 8,0 · MEXICO'], ['dix-sept', '2017', 'M 7,1 · PUEBLA'], ['vingt-deux', '2022', 'M 7,6 · MICHOACÁN']].forEach(([w, y, s], i) => { const t0 = w12(w) - .1; if (t < t0) return; sfx(t0, 'stamp'); const p = eo5(prog(t, t0, .3)), yy = 560 + i * 270;
      X.save(); X.globalAlpha = p; X.fillStyle = 'rgba(6,8,12,.85)'; X.strokeStyle = i ? '#cfd6e4' : RD; X.lineWidth = 4; roundRect(140, yy, 800, 210, 22); X.fill(); X.stroke(); X.fillStyle = i ? '#cfd6e4' : RD; X.fillRect(140, yy, 200, 210); X.restore();
      txt('19', 240, yy + 85, { font: 'anton', size: 96, color: '#0b0d12', alpha: p }); txt('SEPT.', 240, yy + 165, { font: 'mono', size: 30, color: '#0b0d12', alpha: p });
      txt(y, 620, yy + 85, Object.assign({ font: 'anton', size: 90, color: '#fff', alpha: p }, SH)); txt(s, 620, yy + 160, { font: 'mono', size: 30, color: '#cfd6e4', alpha: p }); });
  }
});

// ===== III. LE MEXIQUE MODERNE =====
scene(w13('le') - .05, w14('en') - .05, t => {
  const tb = w13('le', 3) - .05;
  if (t < tb) {
    const pr = cam([-98, 40, 600, 980]), path = drawMap(pr);
    const p = prog(t, w13("l'alena") - .1, .8);
    hiC(path, 'Mexico', GOC, .85); hiC(path, 'United States of America', USC, .7 * clamp(p * 2)); hiC(path, 'Canada', RDC, .6 * clamp(p * 2 - .5));
    topShade(.9, 560); shade(1360, .85);
    dateTag(t, w13('premier'), '1er JANVIER 1994');
    pop(t, w13("l'alena"), "L'ALENA", CX, 480, SWB({ size: 120, color: GO }));
    pop(t, w13('libre-échange'), 'LIBRE-ÉCHANGE · MEXIQUE · USA · CANADA', CX, 1290, SWM({ size: 32 }));
  } else {
    pic(['ezln'], t, tb, 4.2, { z0: 1.04, z1: 1.14, filter: 'saturate(.9) contrast(1.1) brightness(.5)' }, tt => { const pr = cam([-92.6, 16.8, 9000, 900]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .2); city(pr, 'chiapas', tt, 'CHIAPAS', { dy: -54 }); hiC(path, 'Guatemala', '200,200,210', .1); });
    pop(t, w13('même'), 'LE MÊME JOUR…', CX, 340, SW({ size: 66 }));
    pop(t, w13('zapatistes'), 'LES ZAPATISTES SE SOULÈVENT', CX, 1150, SWB({ size: 74, color: RD }));
    tag(t, w13('soulèvent'), 'EZLN · CHIAPAS', CX, 1280, RDC, { size: 46, ink: '#fff' });
  }
});

scene(w14('en') - .05, w15('en') - .05, t => {
  const tb = w14('en', 2) - .05, tc = w14("aujourd'hui") - .05;
  if (t < tb) {
    pic(['fox'], t, w14('en') - .05, 6.5, { z0: 1.04, z1: 1.12, py0: -.25, py1: -.2, filter: 'saturate(.95) contrast(1.08) brightness(.55)' }, tt => { bgDark(tt, BLC); const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', BLC, .25); dim(.35); });
    dateTag(t, w14('deux'), '2000');
    pop(t, w14('vicente'), 'VICENTE FOX ÉLU', CX, 470, SWB({ size: 90, color: '#fff' }));
    yearBar(t, w14('après') - .3, .8, 1050, { col: GR });
    stamp(t, w14('perd'), 'LE PRI PERD LE POUVOIR', CX, 1290, { color: GO, size: 64 });
  } else if (t < tc) {
    bgDark(t, RDC); { const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', RDC, .2 + .3 * prog(t, w14('violence'), .5)); dim(.3); }
    dateTag(t, w14('six'), '2006');
    pop(t, w14('guerre'), 'GUERRE CONTRE LES CARTELS', CX, 480, SWB({ size: 82 }));
    pop(t, w14('violence'), 'LA VIOLENCE EXPLOSE', CX, 1150, SWB({ size: 92, color: RD, sfx: 'boom' }));
  } else {
    bgDark(t);
    dotsField(t, w14('plus') - .2, 1.6, 100, 'rgba(255,255,255,.85)', 90, 560, 900, 420, 10, 60, 2);
    counter(t, w14('plus') - .2, 1.4, 0, 100000, CX, 400, { pre: '+ DE ', size: 120, color: GO });
    pop(t, w14('disparues'), 'PERSONNES DISPARUES', CX, 1160, SWB({ size: 84 }));
    cap(t, w14('disparues'), '1 POINT = 1 000 PERSONNES · REGISTRE NATIONAL (RNPDNO)', 1290);
  }
});

scene(w15('en') - .05, w16("aujourd'hui") - .05, t => {
  pic(['sheinbaum'], t, w15('en') - .05, 4.4, { mode: 'fit', fw: .8, cy: 780, z0: 1, z1: 1.06, bg: '#0b0d12', filter: 'saturate(.95) contrast(1.06) brightness(.7)' }, tt => bgDark(tt, GRC));
  dateTag(t, w15('deux'), '2024');
  pop(t, w15('claudia'), 'CLAUDIA SHEINBAUM', CX, 1120, SWB({ size: 96, color: GO }));
  pop(t, w15('première'), '1re FEMME PRÉSIDENTE DU PAYS', CX, 1240, SWB({ size: 64 }));
});

scene(w16("aujourd'hui") - .05, w17('des') - .05, t => {
  const tb = w16('le', 2) - .05, tc = w16('et') - .05;
  pic(['cdmx', 'angel', 'zocalo'], t, w16("aujourd'hui") - .05, 10.6, { z0: 1.04, z1: 1.18, filter: 'saturate(1) contrast(1.06) brightness(.5)' }, tt => { bgDark(tt, GOC); const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', GOC, .5); });
  if (t < tb) counter(t, w16('environ') - .1, 1, 0, 130, CX, 900, { pre: '≈ ', suf: ' MILLIONS', size: 130, color: GO });
  if (t < tb) pop(t, w16("d'habitants"), "D'HABITANTS", CX, 1030, SW({ size: 70 }));
  else if (t < tc) { dim(.35); pop(t, w16('hispanophone'), '1er PAYS HISPANOPHONE DU MONDE', CX, 340, SWB({ size: 62, color: GO }));
    bars(t, w16('pays') - .1, [['MEXIQUE', 130, GO], ['COLOMBIE', 53, '#cfd6e4'], ['ESPAGNE', 49, '#cfd6e4'], ['ARGENTINE', 46, '#cfd6e4']], 120, 620, 700, { suf: ' M', h: 70, gap: 70, stagger: .15 }); }
  else { dim(.35);
    pop(t, w16('nahuatl'), 'LE NAHUATL DES AZTÈQUES', CX, 380, SWB({ size: 74, color: GO }));
    counter(t, w16('plus') - .1, .9, 0, 1.6, CX, 950, { pre: '+ DE ', suf: ' MILLION', size: 110, fmt: n => n.toFixed(1).replace('.', ','), color: '#fff' });
    pop(t, w16('personnes'), 'DE LOCUTEURS AUJOURD’HUI', CX, 1080, SW({ size: 60 }));
    cap(t, w16('personnes'), 'RECENSEMENT INEGI 2020 : ≈ 1,65 MILLION', 1330); }
});

scene(w17('des') - .05, w17('quelle') - .05, t => {
  bgDark(t, GOC);
  pop(t, w17('olmèques'), 'DES OLMÈQUES À AUJOURD’HUI', CX, 330, SW({ size: 66 }));
  [['m_olmec', 'olmec'], ['cortes', 'conquista'], ['hidalgo', 'grito'], ['revsoldiers', 'villa']].forEach((ks, i) => { const k = has(ks); if (k) card(k, t, w17('olmèques') + i * .18, 160 + i * 253, 560, 230, 300, GO); });
  seriesBar(t, w17('olmèques'), 4, 1000);
  counter(t, w17('trois') - .2, .8, 0, 3000, CX, 1220, { pre: '+ DE ', suf: ' ANS', size: 130, color: GO });
});
scene(w17('quelle') - .05, END, t => ctaScene(t, 's17', tt => { bgDark(tt);
  PARTS.forEach((s, i) => { const t0 = w17('partie') + i * .12; if (tt < t0) return; const p = eo5(prog(tt, t0, .3)), y = 640 + i * 120; X.save(); X.globalAlpha = p; X.fillStyle = 'rgba(6,8,12,.8)'; X.strokeStyle = GO; X.lineWidth = 3; roundRect(190, y - 45, 700, 90, 45); X.fill(); X.stroke(); X.restore(); txt((i + 1) + ' · ' + s, CX, y + 2, { font: 'anton', size: 42, color: '#fff', alpha: p }); }); },
  'QUELLE PARTIE ?', 'DIS-LE EN COMMENTAIRE 💬', 'quelle', 'surpris', ['surpris']));
scene(END, DUR + 1, t => subscribeEnd(t, END, { acc: GO, footer: 'HISTOIRE DU MEXIQUE · PARTIE 4/4' }), { sfx: false });

imp(w1('morts'), 10, null); imp(w2('mexique'), 10, null); imp(w4('assassiner'), 12, null); imp(w11('tlatelolco'), 12, null); imp(w12('séisme'), 18, 'rumble'); imp(w14('violence'), 10, null);
