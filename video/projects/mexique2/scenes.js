// ===== HISTOIRE DU MEXIQUE · PARTIE 2/4 : LA CONQUÊTE ET LA NOUVELLE-ESPAGNE (≈ 2 min 35) =====
const END = w16('et') - .05; window.DUR = END + 4.35;
FX_GRAIN = .05; FX_VIGN = .42;
const FIT = (o = {}) => Object.assign({ mode: 'fit', fw: .86, z0: 1, z1: 1.06, cy: 900, filter: 'saturate(1) contrast(1.06) brightness(.9)', bg: '#0b0d12' }, o);
const SP = '#ff5a5a', SPC = '255,90,90', AL = GO, ALC = GOC;   // Espagnols / alliés indigènes

useHud([[w3('en') - .05, 'I', 'LA CONQUÊTE'], [w10('sur') - .05, 'II', 'LA NOUVELLE-ESPAGNE'], [w15('à') - .05, '', '']], GO);

// ===== 0. ACCROCHE : quelques centaines contre un empire… mais pas seuls =====
scene(0, w2('voici') - .05, t => {
  pic(['lienzo', 'conquista', 'conquest', 'cortes_l'], t, -.5, 6.5, { z0: 1.12, z1: 1.2, filter: 'saturate(.9) contrast(1.1) brightness(.45)', top: .9, sb: 1500, sa: .7 }, tt => bgDark(tt, SPC));
  dim(.25);
  txt("QUELQUES CENTAINES D'ESPAGNOLS", CX, 320, SW({ size: 66 }));
  txt('ONT FAIT TOMBER UN EMPIRE', CX, 420, SWB({ size: 86, color: GO }));
  txt('1 POINT = 100 PERSONNES', CX, 560, { font: 'mono', size: 26, color: 'rgba(255,255,255,.7)', ls: 3 });
  dotsField(t, -1, .01, 6, SP, CX - 90, 600, 180, 40, 12, 30);
  txt('ESPAGNOLS', CX, 700, Object.assign({ font: 'anton', size: 38, color: SP }, SH));
  pop(t, w1('mais') - .05, 'MAIS ILS N’ÉTAIENT PAS SEULS', CX, 790, SWB({ size: 74, color: '#fff' }));
  dotsField(t, w1('mais'), 1.5, 600, AL, 90, 850, 900, 480, 5.5, 18, 3);
  pop(t, w1('seuls') - .1, 'ALLIÉS INDIGÈNES : DES DIZAINES DE MILLIERS', CX, 1360, SWM({ size: 32, color: GO, sfx: 'riser' }));
}, { sfx: false });
scene(w2('voici') - .05, w3('en') - .05, t => titleScene(t, 's2', 2, 'LA CONQUÊTE ET LA NOUVELLE-ESPAGNE',
  tt => pic(['conquista', 'siege', 'conquest', 'cortes_l'], tt, w2('voici') - .05, 4.5, { z0: 1.1, z1: 1.2, filter: 'saturate(.95) contrast(1.1) brightness(.55)' },
    t2 => { const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', GOC, .9); })), { sfx: 'drums', db: -2 });

// ===== I. LA CONQUÊTE =====
scene(w3('en') - .05, w4('à') - .05, t => {
  const pr = cam([-88.5, 20.6, 2300, 980]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .22); hiC(path, 'Cuba', SPC, .4);
  const R = [LL.trinidad, [-85.2, 21.6], LL.cozumel, [-91.8, 19.4], LL.veracruz], p = eio(prog(t, w3('en'), 3.2));
  route(pr, R, p, SP, 5, { dash: [14, 10], head: false });
  const n = R.length - 1, seg = Math.min(n - 1, Math.floor(p * n)), q = p * n - seg, sunk = prog(t, w3('échouer'), .8);
  X.save(); X.globalAlpha = 1 - sunk; ships(pr, [d3.geoInterpolate(R[seg], R[seg + 1])(Math.max(0, q - .25)), d3.geoInterpolate(R[seg], R[seg + 1])(Math.min(1, q))], 1, 11, '#fff'); X.restore();
  if (t > w3('côte')) city(pr, 'veracruz', t, 'VERACRUZ', { col: SP, dy: 60 });
  dateTag(t, w3('mille'), '1519');
  card(has(['cortes', 'cortes_l']) || 'cortes', t, w3('hernán') - .05, CX, 470, 330, 400, SP);
  pop(t, w3('hernán'), 'HERNÁN CORTÉS', CX, 940, SWB({ size: 90, color: '#fff', out: w3('échouer') - .1 }));
  counter(t, w3('cinq') - .2, .6, 0, 500, CX, 1060, { pre: '≈ ', suf: ' HOMMES', size: 70, color: SP, out: w3('échouer') - .1 });
  stamp(t, w3('échouer'), 'NAVIRES ÉCHOUÉS', CX, 1000, { color: RD, size: 78 });
  pop(t, w3('impossible'), 'PAS DE RETOUR POSSIBLE', CX, 1130, SW({ size: 66 }));
}, { sfx: 'waves' });

scene(w4('à') - .05, w5('en') - .05, t => {
  pic(['malinche', 'lienzo', 'm_maya2'], t, w4('à') - .05, 12, { z0: 1.04, z1: 1.16, py0: -.15, py1: .1, filter: 'saturate(.95) contrast(1.08) brightness(.6)' }, tt => bgDark(tt, GOC));
  if (t < w4('parle') - .05) {
    pop(t, w4('femme'), 'UNE JEUNE FEMME INDIGÈNE', CX, 330, SW({ size: 64 }));
    pop(t, w4('offerte'), 'OFFERTE AUX ESPAGNOLS', CX, 430, SWM({ size: 42 }));
    pop(t, w4('malintzin'), 'MALINTZIN', CX, 1150, SWB({ size: 140, color: GO }));
    pop(t, w4('malinche'), '« LA MALINCHE »', CX, 1290, SWS({ size: 80 }));
  } else {
    dim(.45);
    pop(t, w4('parle'), 'ELLE PARLE NAHUATL ET MAYA', CX, 330, SW({ size: 62 }));
    chain(t, w4('parle') + .1, [['ESPAGNOL', 'CORTÉS', SP], ['MAYA', 'AGUILAR ⇄ MALINTZIN', JD], ['NAHUATL', 'MOCTEZUMA', GO]], 760, { w: 290, st: .3 });
    pop(t, w4('interprète'), 'SON INTERPRÈTE', CX, 1000, SWB({ size: 96, color: GO }));
    stamp(t, w4('décisif'), 'RÔLE DÉCISIF', CX, 1180, { color: GO, size: 76 });
    cap(t, w4('parle'), 'AGUILAR, UN ESPAGNOL NAUFRAGÉ, PARLAIT MAYA', 1330);
  }
});

scene(w5('en') - .05, w6('le') - .05, t => {
  const pr = cam([-97.4, 19.35, 9500, 900]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .15); lake(pr, .9);
  route(pr, [LL.veracruz, [-97.2, 19.5], LL.tlaxcala], eio(prog(t, w5('chemin'), 1.6)), SP, 6, { dash: [16, 10] });
  const ally = prog(t, w5("s'allie"), .5), [x, y] = pr(LL.tlaxcala);
  if (t > w5('affronte') && ally < 1) { const k = (t * 3) % 1; X.save(); X.strokeStyle = rgba(RDC, 1 - k); X.lineWidth = 6; X.beginPath(); X.arc(x, y, 20 + k * 120, 0, 7); X.stroke(); X.restore(); }
  if (t > w5('tlaxcala')) { X.save(); X.fillStyle = ally > 0 ? rgba(ALC, .9) : rgba(RDC, .9); X.shadowColor = ally > 0 ? GO : RD; X.shadowBlur = 30; X.beginPath(); X.arc(x, y, 34, 0, 7); X.fill(); X.restore(); city(pr, 'tlaxcala', t, 'TLAXCALA', { dy: -70, size: 46, col: ally > 0 ? GO : RD }); }
  city(pr, 'mexico', t, 'TENOCHTITLAN', { dy: 70, size: 40 });
  if (t > w5('milliers') - .3) for (let i = 0; i < 70; i++) { const q = ((t - w5('milliers') + .3) * .35 + H(i) ) % 1, ll = d3.geoInterpolate(LL.tlaxcala, LL.mexico)(q * .85), [px, py] = pr(ll); X.save(); X.fillStyle = i % 9 ? GO : SP; X.globalAlpha = .9; X.beginPath(); X.arc(px + (H(i + 3) - .5) * 70, py + (H(i + 7) - .5) * 70, 6, 0, 7); X.fill(); X.restore(); }
  pop(t, w5('affronte'), 'IL AFFRONTE TLAXCALA', CX, 330, SW({ size: 66, out: w5("s'allie") - .1 }));
  pop(t, w5("s'allie"), 'PUIS S’ALLIE AVEC ELLE', CX, 330, SWB({ size: 82, color: GO }));
  pop(t, w5('ennemis'), 'ENNEMIS JURÉS DES AZTÈQUES', CX, 1200, SW({ size: 64 }));
  pop(t, w5('milliers'), 'DES MILLIERS DE GUERRIERS', CX, 1300, SWB({ size: 80, color: GO }));
}, { sfx: 'swords', db: -3 });

scene(w6('le') - .05, w7('en') - .05, t => {
  pic(['conquista', 'conquest', 'siege'], t, w6('le') - .05, 8.6, { z0: 1.06, z1: 1.18, px0: -.2, px1: .2, filter: 'saturate(.9) contrast(1.1) brightness(.5)' }, tt => bgDark(tt, GOC));
  dateTag(t, w6('huit'), '8 NOVEMBRE 1519');
  card(has(['moctezuma', 'moctezuma_l']) || 'moctezuma', t, w6('moctezuma') - .05, 300, 520, 400, 500, GO);
  card(has(['cortes', 'cortes_l']) || 'cortes', t, w6('espagnols') - .05, 780, 520, 400, 500, SP);
  if (t > w6('moctezuma')) txt('MOCTEZUMA', 300, 1070, Object.assign({ font: 'anton', size: 50, color: GO }, SH));
  if (t > w6('espagnols')) txt('CORTÉS', 780, 1070, Object.assign({ font: 'anton', size: 50, color: SP }, SH));
  pop(t, w6('tenochtitlan'), 'RENCONTRE À TENOCHTITLAN', CX, 1170, SW({ size: 64, out: w6('otage') - .1 }));
  stamp(t, w6('otage'), 'PRIS EN OTAGE', CX, 1180, { color: RD, size: 86 });
  pop(t, w6('palais'), 'DANS SON PROPRE PALAIS', CX, 1310, SW({ size: 56 }));
});

scene(w7('en') - .05, w8('mais') - .05, t => {
  const tb = w7('la') - .05, tc = w7('et') - .05;
  if (t < tc) {
    pic(['templo', 'sunstone', 'conquista'], t, w7('en') - .05, 8, { z0: 1.08, z1: 1.18, filter: 'saturate(.8) contrast(1.15) brightness(.45)' }, tt => bgDark(tt, RDC));
    tint(RDC, .35 * prog(t, w7('massacrent'), .5));
    dateTag(t, w7('mai'), 'MAI 1520');
    stamp(t, w7('massacrent'), 'MASSACRE', CX, 700, { color: RD, size: 120 });
    pop(t, w7('fête'), 'PENDANT UNE FÊTE RELIGIEUSE', CX, 860, SW({ size: 58 }));
    pop(t, w7('soulève'), 'LA VILLE SE SOULÈVE', CX, 1150, SWB({ size: 92, color: '#fff', sfx: 'crowd' }));
    pop(t, w7('meurt'), 'MOCTEZUMA MEURT', CX, 1280, SW({ size: 70, color: RD }));
    cap(t, w7('meurt'), 'CIRCONSTANCES DÉBATTUES', 1360);
  } else {
    pic(['noche'], t, tc, 4.5, { z0: 1.05, z1: 1.15, filter: 'saturate(.9) contrast(1.1) brightness(.55)' }, tt => {
      const pr = cam([-99.12, 19.45, 60000, 900]), path = drawMap(pr); lake(pr, 1); city(pr, 'mexico', tt, 'TENOCHTITLAN', { col: RD, dy: 70 });
      route(pr, [LL.mexico, [-99.17, 19.455], LL.tlacopan], eio(prog(tt, w7('fuient'), 1.2)), SP, 8, { dash: [16, 10] }); });
    dim(.15, '4,6,20');
    for (let i = 0; i < 26; i++) { const k = ((t - tc) * 1.6 + H(i)) % 1, x = H(i + 5) * WD, y = lerp(-100, 1500, k); X.save(); X.strokeStyle = 'rgba(255,255,255,.7)'; X.lineWidth = 3; X.beginPath(); X.moveTo(x, y); X.lineTo(x - 60, y - 140); X.stroke(); X.restore(); }
    pop(t, w7('fuient'), 'LES ESPAGNOLS FUIENT DE NUIT', CX, 330, SW({ size: 62 }));
    pop(t, w7('noche'), 'LA NOCHE TRISTE', CX, 1150, SWB({ size: 120, color: GO }));
    pop(t, w7('triste'), '« LA NUIT TRISTE » · 30 JUIN 1520', CX, 1290, SWM({ size: 40 }));
  }
}, { sfx: 'drums' });

scene(w8('mais') - .05, w9('cortés') - .05, t => {
  const n = pic(['smallpox'], t, w8('mais') - .05, 8, { z0: 1.04, z1: 1.14, filter: 'saturate(.9) contrast(1.1) brightness(.6)' }, tt => {
    const pr = cam([-98.6, 19.4, 7200, 900]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .12); lake(pr, .8);
    const p = prog(tt, w8('variole') - .3, 4.5);
    for (let i = 0; i < 240; i++) { const a = H(i) * 7, r = Math.sqrt(H(i + 50)) * 900 * p, [x, y] = pr(LL.veracruz); const px = lerp(x, pr(LL.mexico)[0], .6 * p) + Math.cos(a) * r, py = lerp(y, pr(LL.mexico)[1], .6 * p) + Math.sin(a) * r * .7;
      X.save(); X.fillStyle = rgba(RDC, .75); X.shadowColor = RD; X.shadowBlur = 10; X.beginPath(); X.arc(px, py, 5, 0, 7); X.fill(); X.restore(); } });
  pop(t, w8('ennemi'), 'UN ENNEMI INVISIBLE', CX, 330, SW({ size: 70 }));
  pop(t, w8('variole'), 'LA VARIOLE', CX, 1100, SWB({ size: 150, color: RD, sfx: 'heart' }));
  pop(t, w8("d'europe"), "APPORTÉE D'EUROPE", CX, 1230, SWM({ size: 46 }));
  pop(t, w8('milliers'), 'DES MILLIERS DE MORTS', CX, 450, SWB({ size: 80, color: RD }));
  tag(t, w8('empereur'), 'CUITLÁHUAC, LE NOUVEL EMPEREUR, EMPORTÉ', CX, 1320, RDC, { size: 36, ink: '#fff' });
  if (n === 'smallpox') cap(t, w8('mais'), 'CODEX DE FLORENCE (XVIe SIÈCLE)', 1395);
}, { sfx: 'heart' });

scene(w9('cortés') - .05, w10('sur') - .05, t => {
  const tb = w9('après') - .05;
  if (t < tb) {
    const pr = cam([-99.08, 19.45, 48000, 900]), path = drawMap(pr); lake(pr, 1);
    const [cx, cy] = pr(LL.mexico), cl = eio(prog(t, w9('dizaines'), 3));
    for (let i = 0; i < 160; i++) { const a = H(i) * 6.283, r0 = 900 + H(i + 9) * 300, r = lerp(r0, 230 + H(i + 4) * 60, cl); X.save(); X.fillStyle = i % 10 ? GO : SP; X.globalAlpha = clamp(cl * 3); X.beginPath(); X.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .9, 6, 0, 7); X.fill(); X.restore(); }
    if (t > w9('treize') - .05) for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + (t - w9('treize')) * .25, r = 150; X.save(); X.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8); X.rotate(a + 1.57); X.fillStyle = '#fff'; X.shadowColor = '#fff'; X.shadowBlur = 10; X.beginPath(); X.moveTo(0, -14); X.lineTo(8, 8); X.lineTo(-8, 8); X.closePath(); X.fill(); X.restore(); }
    city(pr, 'mexico', t, '', { col: RD, r: 16 });
    pop(t, w9('revient'), 'CORTÉS REVIENT', CX, 330, SWB({ size: 90 }));
    pop(t, w9('dizaines'), "AVEC DES DIZAINES DE MILLIERS D'ALLIÉS", CX, 440, SW({ size: 52, color: GO }));
    pop(t, w9('treize'), '13 NAVIRES SUR LE LAC', CX, 1240, SWB({ size: 88, color: '#fff' }));
  } else {
    pic(['siege', 'conquista', 'conquest'], t, tb, 5.6, { z0: 1.06, z1: 1.18, filter: 'saturate(.9) contrast(1.12) brightness(.5)' }, tt => { const pr = cam([-99.08, 19.45, 48000, 900]), path = drawMap(pr); lake(pr, 1); city(pr, 'mexico', tt, '', { col: RD, r: 18 }); });
    tint('255,120,40', .25 * prog(t, w9('tombe'), .5));
    pop(t, w9('siège'), '≈ 3 MOIS DE SIÈGE', CX, 330, SWB({ size: 92 }));
    dateTag(t, w9('treize', 2), '13 AOÛT 1521', { y: 470 });
    stamp(t, w9('tombe'), 'TENOCHTITLAN TOMBE', CX, 1200, { color: RD, size: 82, sfx: 'fire' });
  }
}, { sfx: 'drums' });

// ===== II. LA NOUVELLE-ESPAGNE =====
scene(w10('sur') - .05, w11('le') - .05, t => {
  const tb = w10('en') - .05;
  if (t < tb) {
    pic(['cathedral', 'cathedral_l'], t, w10('sur') - .05, 6, { z0: 1.05, z1: 1.16, filter: 'saturate(1) contrast(1.08) brightness(.62)' }, tt => bgDark(tt));
    pop(t, w10('ruines'), 'SUR LES RUINES DE TENOCHTITLAN', CX, 330, SW({ size: 58 }));
    pop(t, w10('mexico'), 'MEXICO', CX, 450, SWB({ size: 140, color: GO }));
    tag(t, w10('cathédrale'), 'LA CATHÉDRALE', CX, 1170, GOC, { size: 50 });
    tag(t, w10('détruit'), 'À CÔTÉ DU GRAND TEMPLE DÉTRUIT', CX, 1270, RDC, { size: 42, ink: '#fff' });
  } else {
    bgDark(t, RDC);
    const Y0 = 1180, Y1 = 560, x0 = 120, x1 = 960, P = [[1519, 100], [1530, 70], [1545, 55], [1550, 40], [1565, 32], [1576, 28], [1580, 18], [1600, 11], [1620, 10]], xs = y => lerp(x0, x1, (y - 1519) / 101), ys = v => lerp(Y0, Y1, v / 100);
    const p = eio(prog(t, w10('population'), 2.6));
    X.save(); X.strokeStyle = 'rgba(255,255,255,.25)'; X.lineWidth = 2; X.beginPath(); X.moveTo(x0, Y1); X.lineTo(x0, Y0); X.lineTo(x1, Y0); X.stroke(); X.restore();
    [1519, 1550, 1580, 1620].forEach(y => txt(String(y), xs(y), Y0 + 36, { font: 'mono', size: 24, color: '#cfd6e4' }));
    X.save(); X.beginPath(); X.rect(0, 0, x0 + (x1 - x0) * p, HT); X.clip();
    const g = X.createLinearGradient(0, Y1, 0, Y0); g.addColorStop(0, rgba(RDC, .5)); g.addColorStop(1, rgba(RDC, .05)); X.fillStyle = g; X.beginPath(); X.moveTo(xs(1519), Y0); P.forEach(([y, v]) => X.lineTo(xs(y), ys(v))); X.lineTo(xs(1620), Y0); X.closePath(); X.fill();
    X.strokeStyle = RD; X.lineWidth = 7; X.shadowColor = RD; X.shadowBlur = 20; X.beginPath(); P.forEach(([y, v], i) => i ? X.lineTo(xs(y), ys(v)) : X.moveTo(xs(y), ys(v))); X.stroke(); X.restore();
    [[1520, 'VARIOLE'], [1545, 'COCOLIZTLI'], [1576, 'COCOLIZTLI']].forEach(([y, s], i) => { if (p > (y - 1519) / 101) { txt(s, xs(y), 520 + i * 0 - (i % 2) * 40, { font: 'mono', size: 22, color: '#ffb3b9', ls: 1 }); X.save(); X.strokeStyle = 'rgba(255,179,185,.5)'; X.setLineDash([6, 6]); X.lineWidth = 2; X.beginPath(); X.moveTo(xs(y), 540 - (i % 2) * 40); X.lineTo(xs(y), Y0); X.stroke(); X.restore(); } });
    pop(t, w10('population'), 'POPULATION INDIGÈNE (MEXIQUE CENTRAL)', CX, 330, SW({ size: 48 }));
    counter(t, w10('quatre-vingt-dix') - .3, .8, 0, 90, CX, 430, { pre: '≈ –', suf: ' %', size: 110, color: RD });
    pop(t, w10('épidémies'), 'SURTOUT À CAUSE DES ÉPIDÉMIES', CX, 1300, SWB({ size: 66, color: '#fff' }));
    cap(t, w10('population'), 'ORDRE DE GRANDEUR · LES ESTIMATIONS VARIENT', 1370);
  }
}, { sfx: 'bell', db: -6 });

scene(w11('le') - .05, w12('en') - .05, t => {
  const z = eio(prog(t, w11('même') - .2, 1.6)), pr = mercR(lerp(-100, -192, z), lerp(27, 18, z), Math.exp(lerp(Math.log(820), Math.log(300), z)), 900), path = drawMap(pr);
  const a = prog(t, w11('nouvelle-espagne') - .2, .8);
  hiC(path, ['Mexico', ...CENTRAL_AM, 'Cuba'], GOC, a); zone(pr, path, POLY.texas, GOC, a); zone(pr, path, POLY.cession, GOC, a * (t > w11('californie') - .1 ? 1 : .6)); zone(pr, path, POLY.nordNE, GOC, a);
  hiC(path, 'Philippines', GOC, prog(t, w11('philippines') - .1, .5));
  if (t > w11('californie') && z < .5) lbl(pr, [-120, 37], 'CALIFORNIE', { size: 40 });
  if (t > w11('philippines')) lbl(pr, [122, 12], 'PHILIPPINES', { size: 40, dy: 70 });
  city(pr, 'mexico', t, z < .5 ? 'MEXICO' : '', { dy: 56 });
  dateTag(t, w11('vice-royauté'), '1535 · VICE-ROYAUTÉ', { y: 470 });
  pop(t, w11('nouvelle-espagne'), 'LA NOUVELLE-ESPAGNE', CX, 330, SWB({ size: 96, color: GO }));
  pop(t, w11('immense'), 'IMMENSE', CX, 1260, SWB({ size: 110 }));
}, { sfx: 'paper' });

scene(w12('en') - .05, w13('la') - .05, t => {
  pic(['guadalupe', 'guadalupe_l'], t, w12('en') - .05, 8.8, { z0: 1.0, z1: 1.12, py0: -.25, py1: -.05, filter: 'saturate(1.05) contrast(1.06) brightness(.66)' }, tt => { bgDark(tt, GOC); glow(CX, 820, 600, rgba(GOC, .35)); });
  dateTag(t, w12('mille'), '1531');
  pop(t, w12('tradition'), 'SELON LA TRADITION', CX, 470, SWM({ size: 42, color: GO }));
  pop(t, w12('juan'), 'JUAN DIEGO', CX, 1080, SW({ size: 66, out: w12('vierge', 2) - .1 }));
  pop(t, w12('guadalupe'), 'LA VIERGE DE GUADALUPE', CX, 1150, SWB({ size: 92, color: GO }));
  pop(t, w12('symbole'), 'SYMBOLE DU MEXIQUE', CX, 1280, SW({ size: 66 }));
}, { sfx: 'bell', db: -4 });

scene(w13('la') - .05, w14('la') - .05, t => {
  const tb = w13('le') - .05, tc = w13('il') - .05, AG = '#d9e1ee', AGC = '217,225,238';
  if (t < tb) {
    const pr = cam([-101.5, 21.6, 4200, 900]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .18);
    ['zacatecas', 'guanajuato'].forEach(k => { if (t > w13(k)) { const [x, y] = pr(LL[k]); glow(x, y, 240, rgba(AGC, .5)); city(pr, k, t, k.toUpperCase(), { col: AG, dy: -60, size: 42 }); } });
    city(pr, 'mexico', t, 'MEXICO', { dy: 60 });
    pop(t, w13("l'argent"), "L'ARGENT", CX, 340, SWB({ size: 150, color: AG, sfx: 'coins' }));
    pop(t, w13('montagnes'), "DES MONTAGNES D'ARGENT", CX, 1280, SW({ size: 72 }));
  } else if (t < tc) {
    pic(['peso_mx'], t, tb, 4, FIT({ fw: .8, cy: 860, filter: 'saturate(1) contrast(1.1) brightness(.95)' }), tt => { bgDark(tt, AGC); X.save(); const r = 260 * eo5(prog(tt, tb, .4)); X.fillStyle = '#c9d0db'; X.shadowColor = '#fff'; X.shadowBlur = 40; X.beginPath(); X.arc(CX, 860, r, 0, 7); X.fill(); X.restore(); txt('8 R', CX, 860, { font: 'anton', size: 140 * eo5(prog(tt, tb, .4)) + 1, color: '#8a93a6' }); });
    if (has('peso_mx')) cap(t, tb + .3, '8 RÉAUX FRAPPÉS À MEXICO (1805)', 1390);
    pop(t, w13('peso'), "LE PESO D'ARGENT", CX, 330, SWB({ size: 104, color: AG, sfx: 'coins' }));
    pop(t, w13('première'), '1re MONNAIE MONDIALE', CX, 1300, SWB({ size: 88, color: GO }));
  } else {
    const pr = mercR(-30, 18, 250, 900), path = drawMap(pr); hiC(path, 'Mexico', GOC, .5);
    route(pr, [LL.acapulco, [-150, 14], [160, 13], LL.manila, LL.canton], eio(prog(t, tc, 1.6)), AG, 5, { dash: [14, 10] });
    route(pr, [LL.veracruz, [-60, 28], LL.cadiz], eio(prog(t, tc + .2, 1.4)), AG, 5, { dash: [14, 10] });
    if (t > w13('chine')) city(pr, 'canton', t, 'CHINE', { col: AG, dy: -46, size: 36 });
    hiC(path, 'United States of America', BLC, prog(t, w13('états-unis'), .5));
    lbl(pr, [-178, 21], 'GALION DE MANILLE', { size: 28, color: AG });
    pop(t, w13('circule'), 'IL CIRCULE JUSQU’EN CHINE', CX, 330, SW({ size: 64 }));
    if (t > w13('légale')) dateTag(t, w13('légale'), 'MONNAIE LÉGALE AUX USA → 1857', { y: 1280, size: 40 });
  }
});

scene(w14('la') - .05, w15('à') - .05, t => {
  pic(['castas'], t, w14('la') - .05, 14, { z0: 1.02, z1: 1.12, filter: 'saturate(.9) contrast(1.05) brightness(.4)' }, tt => bgDark(tt));
  dim(.35);
  const rows = [['ESPAGNOLS NÉS EN EUROPE', w14('europe'), GO], ['CRÉOLES (NÉS AU MEXIQUE)', w14('créoles'), '#f2d48a'], ['MÉTIS', w14('métis'), '#cfd6e4'], ['INDIGÈNES', w14('indigènes'), '#aab4c6'], ['ESCLAVES AFRICAINS', w14('africains'), '#8a93a6']];
  rows.forEach(([s, ti, col], i) => { if (t < ti - .1) return; const p = eo5(prog(t, ti - .1, .35)), w = 380 + i * 135, y = 560 + i * 128, hl = i === 1 && t > w14('créoles', 2) - .05;
    X.save(); X.globalAlpha = p; X.fillStyle = hl ? rgba(GOC, .95) : rgba(col.startsWith('#') ? col : col, .18); if (hl) { X.shadowColor = GO; X.shadowBlur = 30; } roundRect(CX - w / 2, y - 50, w, 100, 14); X.fill(); X.strokeStyle = col; X.lineWidth = 3; X.stroke(); X.restore();
    txt(s, CX, y + 2, { font: 'anton', size: 42, color: hl ? '#0b0d12' : '#fff', alpha: p, maxW: w - 30 }); sfx(ti - .1, 'pop'); });
  pop(t, w14('pyramide'), 'UNE SOCIÉTÉ EN PYRAMIDE', CX, 330, SWB({ size: 84 }));
  if (t > w14('créoles', 2)) { pop(t, w14('riches'), 'RICHES MAIS ÉCARTÉS DU POUVOIR', CX, 1230, SW({ size: 58, color: GO })); pop(t, w14('liberté'), 'ILS RÊVENT DE LIBERTÉ', CX, 1330, SWB({ size: 74 })); }
  cap(t, w14('pyramide') + .3, 'HIÉRARCHIE SOCIALE (ET NON PROPORTION DE LA POPULATION)', 440);
}, { sfx: 'paper' });

scene(w15('à') - .05, w16('selon') - .05, t => {
  if (t < w15('la') - .05) {
    pic(['grito', 'hidalgo', 'hidalgo_l'], t, w15('à') - .05, 5.5, { z0: 1.05, z1: 1.16, filter: 'saturate(.95) contrast(1.1) brightness(.55)' }, tt => bgDark(tt, GOC));
    dateTag(t, w15('seize'), "16 SEPTEMBRE 1810");
    pop(t, w15('curé'), 'UN CURÉ…', CX, 1120, SWB({ size: 100 }));
    pop(t, w15('cloche'), 'FAIT SONNER LA CLOCHE', CX, 1250, SWB({ size: 84, color: GO, sfx: 'bell' }));
    return;
  }
  bgDark(t); const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', GOC, .5); dim(.55);
  pop(t, w15('suite'), 'LA SUITE', CX, 560, SWM({ size: 48, color: GO }));
  pop(t, w15('partie'), "PARTIE 3 : L'INDÉPENDANCE", CX, 680, SWB({ size: 92 })); seriesBar(t, w15('partie'), 3, 900);
});
scene(w16('selon') - .05, END, t => ctaScene(t, 's16', tt => pic(['lienzo', 'conquista', 'conquest'], tt, w16('selon'), 6, { z0: 1.1, z1: 1.15, filter: 'brightness(.5)' }, bgDark),
  'CORTÉS ? LES ALLIÉS ? LA VARIOLE ?', 'DIS-LE EN COMMENTAIRE 💬', 'selon', 'aztèques', ['vraiment', 'aztèques']));
scene(END, DUR + 1, t => subscribeEnd(t, END, { acc: GO, footer: 'HISTOIRE DU MEXIQUE · PARTIE 2/4' }), { sfx: false });

imp(w2('mexique'), 10, null); imp(w3('échouer'), 8, null); imp(w7('massacrent'), 12, null); imp(w8('variole'), 10, null); imp(w9('tombe'), 14, 'boom'); imp(w6('otage'), 8, null);
