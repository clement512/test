// ===== HISTOIRE DU MEXIQUE · PARTIE 3/4 : LE SIÈCLE DES TEMPÊTES (≈ 2 min 40) =====
const END = w16('et') - .05; window.DUR = END + 4.35;
FX_GRAIN = .05; FX_VIGN = .42;
const FIT = (o = {}) => Object.assign({ mode: 'fit', fw: .86, z0: 1, z1: 1.06, cy: 900, filter: 'saturate(1) contrast(1.06) brightness(.9)', bg: '#0b0d12' }, o);
const US = '#5b8dff', USC = '91,141,255', FR = '#7fa8ff';
const POS = { cal: [-120.3, 37.4], nev: [-116.9, 39.8], uta: [-111.6, 40.6], ari: [-112.2, 32.9], nmx: [-105.8, 35.7], tex: [-99.3, 31.3] };

useHud([[w3('le') - .05, 'I', "L'INDÉPENDANCE"], [w7('en') - .05, 'II', 'LA GUERRE AVEC LES ÉTATS-UNIS'], [w10('puis') - .05, 'III', 'JUÁREZ ET MAXIMILIEN'], [w13('un') - .05, 'IV', 'LE PORFIRIAT'], [w16('quel') - .05, '', '']], GO);

// ===== 0. ACCROCHE =====
scene(0, w1('et') - .05, t => {
  const pr = cam([-104.5, 30, 1150, 960]), path = drawMap(pr), lost = prog(t, w1('moitié') - .1, .5);
  mex1821(pr, path, GOC, 1, { cs: lost > 0 ? RDC : GOC, tx: lost > 0 ? RDC : GOC });
  if (lost > 0) { const k = .5 + .5 * Math.sin(t * 10); X.save(); X.globalAlpha = .4 * k * lost; zone(pr, path, POLY.cession, '255,255,255', 1); zone(pr, path, POLY.texas, '255,255,255', 1); X.restore(); }
  topShade(.92, 620); shade(1350, .9);
  dateTag(t, -1, 'LE MEXIQUE EN 1821', { y: 330, sfx: false });
  txt('LA MOITIÉ DE SON TERRITOIRE', CX, 450, SWB({ size: 76 }));
  txt('PERDUE EN MOINS DE 30 ANS', CX, 545, SW({ size: 58, color: RD }));
  counter(t, w1('moitié') - .1, .6, 0, 55, CX, 1240, { pre: '≈ –', suf: ' %', size: 140, color: RD });
}, { sfx: false });
scene(w1('et') - .05, w2('voici') - .05, t => {
  pic(['manet', 'execution'], t, w1('et') - .05, 3, { z0: 1.04, z1: 1.12, filter: 'saturate(.95) contrast(1.1) brightness(.6)' }, tt => bgDark(tt, RDC));
  pop(t, w1('fusillé'), 'ET IL A FUSILLÉ', CX, 340, SW({ size: 70 }));
  pop(t, w1('empereur'), "UN EMPEREUR VENU D'EUROPE", CX, 450, SWB({ size: 82, color: GO }));
  stamp(t, w1('fusillé') + .1, '1867', CX, 1200, { color: RD, size: 110, sfx: 'volley' });
});
scene(w2('voici') - .05, w3('le') - .05, t => titleScene(t, 's2', 3, 'LE SIÈCLE DES TEMPÊTES',
  tt => pic(['chapultepec', 'chapultepec_l', 'grito'], tt, w2('voici') - .05, 4, { z0: 1.1, z1: 1.2, filter: 'saturate(.95) contrast(1.1) brightness(.55)' },
    t2 => { const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', GOC, .9); })), { sfx: 'drums', db: -2 });

// ===== I. L'INDÉPENDANCE =====
scene(w3('le') - .05, w4('mais') - .05, t => {
  const tb = w3('des') - .05;
  if (t < tb) {
    pic(['grito', 'hidalgo', 'hidalgo_l'], t, w3('le') - .05, 6.2, { z0: 1.04, z1: 1.16, filter: 'saturate(1) contrast(1.08) brightness(.6)' }, tt => bgDark(tt));
    dateTag(t, w3('seize'), '16 SEPTEMBRE 1810');
    pop(t, w3('miguel'), 'MIGUEL HIDALGO', CX, 1120, SWB({ size: 104, color: GO }));
    pop(t, w3('soulever'), '« EL GRITO DE DOLORES »', CX, 1250, SWS({ size: 70, sfx: 'bell' }));
  } else {
    const pr = cam([-100.6, 20.4, 7200, 860]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .18);
    city(pr, 'dolores', t, 'DOLORES', { dy: -54 }); city(pr, 'guanajuato', t, 'GUANAJUATO', { dy: 60, size: 32 }); city(pr, 'mexico', t, 'MEXICO', { dy: 60, size: 32 });
    for (let i = 0; i < 180; i++) { const q = eio(prog(t, tb + H(i) * .8, 3)), ll = d3.geoInterpolate(LL.dolores, i % 2 ? LL.guanajuato : LL.queretaro)(q * .95), [x, y] = pr(ll);
      if (q > 0) { X.save(); X.fillStyle = GO; X.globalAlpha = .85; X.beginPath(); X.arc(x + (H(i + 2) - .5) * 160, y + (H(i + 5) - .5) * 160, 5, 0, 7); X.fill(); X.restore(); } }
    pop(t, w3('dizaines'), 'DES DIZAINES DE MILLIERS', CX, 330, SWB({ size: 86, color: GO }));
    pop(t, w3('paysans'), 'DE PAYSANS LE SUIVENT', CX, 440, SW({ size: 62 }));
    card(has(['guadalupe', 'guadalupe_l']) || 'guadalupe', t, w3('vierge') - .05, CX, 960, 260, 330, GO);
    pop(t, w3('guadalupe'), 'BANNIÈRE : LA VIERGE DE GUADALUPE', CX, 1330, SWM({ size: 34, color: GO }));
  }
}, { sfx: 'bell', db: -4 });

scene(w4('mais') - .05, w5('finalement') - .05, t => {
  const tb = w4('sa') - .05, tc = w4('le') - .05;
  if (t < tb) { pic(['hidalgo', 'hidalgo_l', 'grito'], t, w4('mais') - .05, 2.4, { z0: 1.06, z1: 1.12, py0: -.25, py1: -.2, filter: 'grayscale(.3) contrast(1.1) brightness(.6)' }, tt => bgDark(tt, RDC));
    pop(t, w4('capturé'), 'CAPTURÉ', CX, 1130, SWB({ size: 110 })); stamp(t, w4('fusillé'), 'FUSILLÉ · 1811', CX, 1270, { color: RD, size: 80, sfx: 'volley' }); }
  else if (t < tc) { pic(['alhondiga', 'guanajuato', 'guanajuato_l'], t, tb, 3.4, { z0: 1.05, z1: 1.14, filter: 'grayscale(.4) contrast(1.1) brightness(.5)' }, tt => bgDark(tt, RDC));
    pop(t, w4('tête'), 'SA TÊTE EXPOSÉE DANS UNE CAGE', CX, 340, SW({ size: 62 }));
    counter(t, w4('dix') - .2, .5, 0, 10, CX, 1150, { suf: ' ANS', size: 160, color: RD });
    pop(t, w4('exposée'), 'À GUANAJUATO, JUSQU’EN 1821', CX, 1290, SWM({ size: 40 })); }
  else { pic(['morelos', 'morelos_l'], t, tc, 3.6, { z0: 1.06, z1: 1.14, py0: -.2, py1: -.1, filter: 'saturate(.95) contrast(1.1) brightness(.6)' }, tt => bgDark(tt));
    pop(t, w4('morelos'), 'JOSÉ MARÍA MORELOS', CX, 1120, SWB({ size: 92, color: GO }));
    pop(t, w4('lutte'), 'REPREND LA LUTTE', CX, 1230, SW({ size: 60 }));
    stamp(t, w4('sort'), 'FUSILLÉ · 1815', CX, 1330, { color: RD, size: 66, sfx: 'volley' }); }
});

scene(w5('finalement') - .05, w6('le') - .05, t => {
  const tb = w5('en') - .05, tc = w5('iturbide', 2) - .05;
  if (t < tb || t >= tc) pic(['iturbide'], t, w5('finalement') - .05, 11.5, FIT({ cy: 1000, z0: 1, z1: 1.08, filter: 'saturate(1) contrast(1.08) brightness(.62)' }), tt => { bgDark(tt, GOC); });
  else { bgDark(t, MXGC); flagDraw(t, tb, 820, 820); dim(.15); }
  if (t < tb) { pop(t, w5('officier'), 'UN OFFICIER ROYALISTE', CX, 340, SW({ size: 64 }));
    pop(t, w5('agustín'), 'AGUSTÍN DE ITURBIDE', CX, 1150, SWB({ size: 92, color: GO }));
    pop(t, w5('change'), '⇄ CHANGE DE CAMP', CX, 1280, SWB({ size: 76, color: '#fff' })); }
  else if (t < tc) { dateTag(t, w5('mille'), '27 SEPTEMBRE 1821');
    pop(t, w5('indépendant'), 'INDÉPENDANT !', CX, 1250, SWB({ size: 140, color: GR, sfx: 'crowd' })); }
  else { pop(t, w5('couronner'), 'EMPEREUR AGUSTÍN Ier', CX, 1130, SWB({ size: 92, color: GO }));
    if (t > w5('couronner')) dateTag(t, w5('couronner'), '1822', { y: 1010 });
    stamp(t, w5('fusillé'), 'FUSILLÉ · 1824', CX, 1270, { color: RD, size: 80, sfx: 'volley' }); }
});

scene(w6('le') - .05, w7('en') - .05, t => {
  const tb = w6('mais') - .05;
  if (t < tb) {
    const pr = cam([-104, 30.5, 880, 1000]), path = drawMap(pr); mex1821(pr, path, GOC, prog(t, w6('pays') - .2, .6));
    if (t > w6("l'oregon") - .1) { const p = eio(prog(t, w6("l'oregon") - .1, .7)), [x0, y] = pr([-124.5, 42]), [x1] = pr([-106.3, 42]); X.save(); X.strokeStyle = '#fff'; X.lineWidth = 5; X.setLineDash([16, 10]); X.beginPath(); X.moveTo(x0, y); X.lineTo(lerp(x0, x1, p), y); X.stroke(); X.restore(); lbl(pr, [-118, 44.2], 'OREGON', { size: 40, color: '#cfd6e4' }); }
    topShade(.9, 560);
    pop(t, w6('nouveau'), 'LE NOUVEAU PAYS', CX, 330, SW({ size: 64 }));
    pop(t, w6("l'oregon"), "JUSQU'AUX PORTES DE L'OREGON", CX, 440, SWB({ size: 72, color: GO }));
    tag(t, w6("l'oregon") + .4, 'PLUS DE 4 MILLIONS DE KM²', CX, 1300, GOC, { size: 46 });
  } else {
    pic(['santaanna', 'santaanna_l'], t, tb, 5.4, FIT({ cy: 880, z0: 1, z1: 1.07, filter: 'saturate(.95) contrast(1.08) brightness(.62)' }), tt => bgDark(tt));
    pop(t, w6('instable'), 'MAIS INSTABLE', CX, 340, SWB({ size: 92, color: RD }));
    pop(t, w6('santa'), 'SANTA ANNA', CX, 1080, SWB({ size: 120, color: GO }));
    const n = Math.floor(11 * eo(prog(t, w6('onze') - .2, .9)));
    for (let i = 0; i < 11; i++) { const x = CX - 400 + i * 80, on = i < n; X.save(); X.fillStyle = on ? GO : 'rgba(255,255,255,.15)'; if (on) { X.shadowColor = GO; X.shadowBlur = 14; } roundRect(x - 26, 1180, 52, 70, 10); X.fill(); X.restore(); }
    pop(t, w6('onze'), '11 FOIS PRÉSIDENT', CX, 1320, SW({ size: 64 }));
  }
}, { sfx: 'paper' });

// ===== II. LA GUERRE AVEC LES ÉTATS-UNIS =====
scene(w7('en') - .05, w8('en') - .05, t => {
  const pr = cam([-98.5, 29.6, 3000, 900]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .45); hiC(path, 'United States of America', USC, .12);
  const rev = prog(t, w7('révolte'), .5), ind = prog(t, w7('indépendant'), .5), us = prog(t, w7('américain'), .5);
  zone(pr, path, POLY.texas, us > 0 ? USC : ind > 0 ? '235,235,245' : rev > 0 ? RDC : GOC, 1);
  if (t > w7('alamo')) { city(pr, 'alamo', t, 'FORT ALAMO', { col: RD, dy: 56 }); }
  if (t > w7('capturé')) { city(pr, 'sanjacinto', t, 'SAN JACINTO', { col: GO, dy: -54 }); }
  dateTag(t, w7('mille'), t < w7('américain') ? '1836' : '1845');
  pop(t, w7('texas'), 'LE TEXAS SE RÉVOLTE', CX, 470, SWB({ size: 80, out: w7('santa') - .1 }));
  if (has(['alamo', 'alamo_l']) && t > w7('alamo') - .05 && t < w7('mais')) card(has(['alamo', 'alamo_l']), t, w7('alamo') - .05, CX, 420, 640, 380, RD);
  pop(t, w7('capturé'), 'SANTA ANNA CAPTURÉ', CX, 1180, SWB({ size: 84, color: GO, out: w7('indépendant') - .1 }));
  pop(t, w7('indépendant'), 'RÉPUBLIQUE DU TEXAS', CX, 1180, SWB({ size: 88, color: '#fff', out: w7('américain') - .1 }));
  pop(t, w7('américain'), 'PUIS ANNEXÉ PAR LES ÉTATS-UNIS', CX, 1180, SWB({ size: 70, color: US }));
}, { sfx: 'gunfire' });

scene(w8('en') - .05, w9('en') - .05, t => {
  const tb = w8('au') - .05, tc = w8('puis') - .05;
  if (t < tb) {
    const pr = cam([-103, 28, 1050, 920]), path = drawMap(pr); mex1821(pr, path, GOC, .85, { tx: USC }); hiC(path, 'United States of America', USC, .25);
    const p = prog(t, w8('envahissent') - .3, 2.4);
    route(pr, [[-97.4, 27.8], [-97.5, 25.87], [-100.31, 25.67], [-101.0, 25.42]], eio(clamp(p * 1.3)), US, 7);
    route(pr, [[-90.07, 29.95], [-94, 22], LL.veracruz, LL.puebla, LL.mexico], eio(clamp(p * 1.3 - .15)), US, 7);
    route(pr, [[-94.92, 39.1], [-105.94, 35.69], [-117.16, 32.72]], eio(clamp(p * 1.3 - .3)), US, 7);
    dateTag(t, w8('mille'), '1846 – 1848');
    pop(t, w8('envahissent'), 'LES ÉTATS-UNIS ENVAHISSENT', CX, 1250, SWB({ size: 76, color: US }));
  } else if (t < tc) {
    pic(['chapultepec', 'chapultepec_l', 'ninos'], t, tb, 6, { z0: 1.04, z1: 1.16, filter: 'saturate(.95) contrast(1.1) brightness(.55)' }, tt => bgDark(tt));
    pop(t, w8('chapultepec'), 'CHÂTEAU DE CHAPULTEPEC', CX, 340, SWB({ size: 84, color: GO }));
    if (t > w8('six') - .05) { dim(.3); for (let i = 0; i < 6; i++) person(CX - 375 + i * 150, 1130, 300, eo(prog(t, w8('six') + i * .08, .3)), 'rgba(255,255,255,.92)'); }
    pop(t, w8('cadets'), '6 JEUNES CADETS', CX, 690, SWB({ size: 92 }));
    pop(t, w8('niños'), 'LES NIÑOS HÉROES', CX, 1250, SWB({ size: 100, color: GO }));
  } else {
    pic(['scott', 'chapultepec_l', 'chapultepec'], t, tc, 2, { z0: 1.06, z1: 1.12, filter: 'saturate(.9) contrast(1.1) brightness(.55)' }, tt => bgDark(tt, USC));
    stamp(t, w8('tombe'), 'MEXICO TOMBE · SEPT. 1847', CX, 1100, { color: RD, size: 72 });
  }
}, { sfx: 'cannon' });

scene(w9('en') - .05, w10('puis') - .05, t => {
  const tb = w9('ironie') - .05;
  if (t < tb) {
    const pr = cam([-105, 31, 1350, 1000]), path = drawMap(pr), cd = prog(t, w9('céder'), .5), mv = prog(t, w9('moitié'), .6);
    hiC(path, 'United States of America', USC, .18);
    mex1821(pr, path, GOC, 1, { cs: mv > 0 ? USC : cd > 0 ? RDC : GOC, tx: mv > 0 ? USC : t > w9('texas') ? RDC : USC });
    [['californie', 'cal', 'CALIFORNIE'], ['nevada', 'nev', 'NEVADA'], ["l'utah", 'uta', 'UTAH'], ["l'arizona", 'ari', 'ARIZONA'], ['nouveau-mexique', 'nmx', 'NOUVEAU-MEXIQUE'], ['texas', 'tex', 'TEXAS']].forEach(([w, k, s]) => { if (t > w9(w)) lbl(pr, POS[k], s, { size: 36 }); });
    topShade(.9, 540); shade(1380, .85);
    dateTag(t, w9('mille'), '1848 · TRAITÉ DE GUADALUPE HIDALGO', { size: 34 });
    pop(t, w9('céder'), 'LE MEXIQUE DOIT CÉDER', CX, 470, SWB({ size: 72, color: RD }));
    counter(t, w9('moitié') - .2, .7, 0, 55, CX, 1180, { pre: '≈ –', suf: ' %', size: 130, color: RD });
    pop(t, w9('territoire'), 'PLUS DE LA MOITIÉ DU TERRITOIRE', CX, 1310, SW({ size: 58 }));
  } else {
    pic(['gold', 'goldrush'], t, tb, 4.2, { z0: 1.05, z1: 1.14, filter: 'sepia(.35) saturate(1.1) contrast(1.08) brightness(.6)' }, tt => bgDark(tt, GOC));
    pop(t, w9('ironie'), 'IRONIE…', CX, 340, SWS({ size: 92, color: GO }));
    const a = eo(prog(t, w9('neuf') - .1, .4));
    if (a > 0) { X.save(); X.globalAlpha = a; X.fillStyle = 'rgba(6,8,12,.82)'; roundRect(90, 880, 900, 280, 26); X.fill(); X.strokeStyle = GO; X.lineWidth = 3; X.stroke();
      X.strokeStyle = '#fff'; X.lineWidth = 5; X.beginPath(); X.moveTo(210, 1010); X.lineTo(870, 1010); X.stroke(); [210, 870].forEach(x => { X.beginPath(); X.arc(x, 1010, 14, 0, 7); X.fillStyle = x < 500 ? GO : RD; X.fill(); }); X.restore();
      txt('24 JANV. 1848', 210, 950, { font: 'mono', size: 30, color: GO, alpha: a }); txt('OR EN CALIFORNIE', 210, 1070, { font: 'anton', size: 34, color: '#fff', alpha: a });
      txt('2 FÉV. 1848', 870, 950, { font: 'mono', size: 30, color: RD, alpha: a }); txt('TRAITÉ SIGNÉ', 870, 1070, { font: 'anton', size: 34, color: '#fff', alpha: a });
      txt('9 JOURS', CX, 1010 - 2, Object.assign({ font: 'anton', size: 54, color: GO, alpha: a }, SH)); }
    pop(t, w9("l'or"), "DE L'OR !", CX, 1270, SWB({ size: 120, color: GO, sfx: 'coins' }));
  }
});

// ===== III. JUÁREZ ET MAXIMILIEN =====
scene(w10('puis') - .05, w11('ruiné') - .05, t => {
  pic(['juarez', 'juarez_l'], t, w10('puis') - .05, 9.5, { z0: 1.04, z1: 1.16, py0: -.25, py1: -.1, filter: 'saturate(.95) contrast(1.1) brightness(.58)' }, tt => bgDark(tt, GRC));
  pop(t, w10('benito'), 'BENITO JUÁREZ', CX, 330, SWB({ size: 110, color: GR }));
  [['zapotèque', 'INDIGÈNE ZAPOTÈQUE'], ['orphelin', 'ORPHELIN'], ['avocat', 'AVOCAT'], ['président', 'PRÉSIDENT']].forEach(([w, s], i) => { if (t < w10('ses') - .05) tag(t, w10(w), (i ? '→ ' : '') + s, CX, 975 + i * 98, i === 3 ? GOC : '230,234,242', { size: 46 }); });
  pop(t, w10('séparent'), "L'ÉGLISE ≠ L'ÉTAT", CX, 1080, SWB({ size: 96, color: '#fff' }));
  stamp(t, w10('guerre'), 'GUERRE CIVILE · 1858-1861', CX, 1250, { color: RD, size: 64 });
});

scene(w11('ruiné') - .05, w12('mais') - .05, t => {
  const tb = w11('le', 2) - .05;
  if (t < tb) {
    const pr = mercR(-50, 33, 380, 900), path = drawMap(pr); hiC(path, 'Mexico', GOC, .7); hiC(path, 'France', BLC, prog(t, w11('napoléon'), .4));
    route(pr, [[-1.5, 46], [-40, 30], LL.veracruz], eio(prog(t, w11('envoie'), 1.2)), FR, 7);
    pop(t, w11('ruiné'), 'RUINÉ', CX, 330, SWB({ size: 110, color: RD }));
    stamp(t, w11('suspend'), 'DETTE SUSPENDUE · 1861', CX, 470, { color: RD, size: 60 });
    pop(t, w11('napoléon'), 'NAPOLÉON III ENVOIE SON ARMÉE', CX, 1260, SWB({ size: 70, color: FR }));
  } else {
    pic(['puebla', 'puebla_l'], t, tb, 8.6, { z0: 1.04, z1: 1.14, filter: 'saturate(.95) contrast(1.1) brightness(.55)' }, tt => { bgDark(tt, GRC); const pr = cam([-97.6, 19.2, 9000, 900]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .15);
      route(pr, [LL.veracruz, [-97.2, 18.9], LL.puebla], eio(prog(tt, tb, 1.2)), '#7fa8ff', 7); city(pr, 'veracruz', tt, 'VERACRUZ', { dy: 56, size: 32 }); city(pr, 'mexico', tt, 'MEXICO', { dy: -50, size: 32 });
      const g = prog(tt, w11('battent'), .5); if (g > 0) { const [x, y] = pr(LL.puebla); X.save(); X.globalAlpha = 1 - g * .6; X.strokeStyle = GR; X.lineWidth = 8; X.beginPath(); X.arc(x, y, 30 + 160 * eo(g), 0, 7); X.stroke(); X.restore(); } city(pr, 'puebla', tt, 'PUEBLA', { col: GR, dy: 60 }); });
    dateTag(t, w11('cinq'), '5 MAI 1862 · PUEBLA');
    pop(t, w11('battent'), 'VICTOIRE MEXICAINE', CX, 470, SWB({ size: 84, color: GR, sfx: 'cannon' }));
    pop(t, w11('cinco'), 'CINCO DE MAYO', CX, 1100, SWB({ size: 130, color: GO }));
    tag(t, w11('plus'), "PLUS FÊTÉ AUX ÉTATS-UNIS QU'AU MEXIQUE", CX, 1260, USC, { size: 40, ink: '#fff' });
  }
}, { sfx: 'paper' });

scene(w12('mais') - .05, w13('un') - .05, t => {
  const tb = w12('juárez') - .05, tc = w12('maximilien', 2) - .05;
  if (t < tb) {
    pic(['maximilien', 'maximilian_l'], t, w12('mais') - .05, 6.8, { z0: 1.04, z1: 1.16, py0: -.25, py1: -.1, filter: 'saturate(.95) contrast(1.08) brightness(.6)' }, tt => bgDark(tt, BLC));
    pop(t, w12('reviennent'), 'LES FRANÇAIS REVIENNENT', CX, 330, SW({ size: 64 }));
    pop(t, w12('mexico'), 'ET PRENNENT MEXICO · 1863', CX, 430, SWM({ size: 42 }));
    pop(t, w12('maximilien'), 'MAXIMILIEN DE HABSBOURG', CX, 1150, SWB({ size: 82, color: GO }));
    tag(t, w12('autrichien'), 'EMPEREUR AUTRICHIEN DU MEXIQUE · 1864', CX, 1280, GOC, { size: 38 });
  } else if (t < tc) {
    const pr = mercR(-50, 33, 380, 900), path = drawMap(pr); hiC(path, 'Mexico', GRC, .7); hiC(path, 'France', BLC, .5);
    route(pr, [LL.veracruz, [-40, 30], [-1.5, 46]], eio(prog(t, w12('repartent') - .3, 1.2)), FR, 7);
    pop(t, w12('résiste'), 'JUÁREZ RÉSISTE', CX, 330, SWB({ size: 100, color: GR }));
    dateTag(t, w12('mille'), '1867', { y: 470 });
    pop(t, w12('repartent'), 'LES FRANÇAIS REPARTENT', CX, 1260, SWB({ size: 76, color: FR }));
  } else {
    pic(['manet', 'execution'], t, tc, 2.5, { z0: 1.08, z1: 1.16, filter: 'saturate(.95) contrast(1.1) brightness(.6)' }, tt => bgDark(tt, RDC));
    pop(t, w12('capturé'), 'MAXIMILIEN CAPTURÉ', CX, 340, SWB({ size: 82 }));
    stamp(t, w12('fusillé'), 'FUSILLÉ · 19 JUIN 1867', CX, 1200, { color: RD, size: 74, sfx: 'volley' });
    if (has('manet')) cap(t, tc, 'ÉDOUARD MANET, « L’EXÉCUTION DE MAXIMILIEN »', 1330);
  }
});

// ===== IV. LE PORFIRIAT =====
scene(w13('un') - .05, w14('mais') - .05, t => {
  const tb = w13('les') - .05;
  if (t < tb) {
    pic(['diaz', 'diaz_l'], t, w13('un') - .05, 5.6, { z0: 1.04, z1: 1.14, py0: -.25, py1: -.15, filter: 'saturate(.95) contrast(1.1) brightness(.6)' }, tt => bgDark(tt));
    pop(t, w13('héros'), 'UN HÉROS DE PUEBLA', CX, 340, SW({ size: 64 }));
    pop(t, w13('porfirio'), 'PORFIRIO DÍAZ', CX, 1130, SWB({ size: 120, color: GO }));
    if (t > w13('régner')) dateTag(t, w13('régner'), '1876 – 1911', { y: 1270 });
  } else {
    const pr = cam([-102, 24, 1800, 860]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .2);
    rails(pr, eio(prog(t, w13('passent'), 2.6)));
    counter(t, w13('six') - .1, 1.6, 600, 20000, CX, 1220, { suf: ' KM', size: 110, color: '#e9eef6', sfx: 'train' });
    pop(t, w13('chemins'), 'LES CHEMINS DE FER', CX, 330, SWB({ size: 96 }));
    pop(t, w13('capitaux'), 'CAPITAUX ÉTRANGERS', CX, 1330, SWM({ size: 44, color: GO }));
  }
});

scene(w14('mais') - .05, w15('en') - .05, t => {
  const tb = w14('on') - .05;
  if (t < tb) {
    pic(['hacienda', 'peons'], t, w14('mais') - .05, 6, { z0: 1.04, z1: 1.14, filter: 'sepia(.3) contrast(1.1) brightness(.55)' }, tt => bgDark(tt));
    pop(t, w14('propriétaires'), 'QUELQUES GRANDS PROPRIÉTAIRES', CX, 340, SW({ size: 60 }));
    pop(t, w14("l'essentiel"), "POSSÈDENT L'ESSENTIEL DES TERRES", CX, 450, SWB({ size: 72, color: GO }));
    pop(t, w14('paysans'), 'LA PLUPART DES PAYSANS', CX, 1160, SW({ size: 64 }));
    stamp(t, w14('rien'), "N'ONT RIEN", CX, 1280, { color: RD, size: 96 });
  } else {
    bgDark(t, USC);
    card(has(['diaz', 'diaz_l']) || 'diaz', t, tb, CX, 380, 300, 360, GO);
    pop(t, w14('prête'), 'PHRASE ATTRIBUÉE À DÍAZ', CX, 830, SWM({ size: 36, color: GO }));
    say(t, 's14', 'pauvre', 'états-unis', CX, 1060, { size: 78, upper: true, hl: ['dieu', 'états-unis'], maxW: 920 });
  }
});

scene(w15('en') - .05, w16('quel') - .05, t => {
  if (t < w15('la') - .05) {
    pic(['diaz', 'diaz_l'], t, w15('en') - .05, 7, { z0: 1.12, z1: 1.2, py0: -.2, py1: -.25, filter: 'grayscale(.4) contrast(1.15) brightness(.5)' }, tt => bgDark(tt, RDC));
    dateTag(t, w15('mille'), '1910');
    counter(t, w15('quatre-vingts') - .2, .6, 0, 80, CX, 1000, { pre: 'PRÈS DE ', suf: ' ANS', size: 92 });
    stamp(t, w15('réélire'), 'RÉÉLU… ENCORE', CX, 1150, { color: GO, size: 76 });
    tint(RDC, .4 * prog(t, w15('exploser') - .1, .3));
    pop(t, w15('exploser'), 'LE PAYS VA EXPLOSER', CX, 1290, SWB({ size: 92, color: RD, sfx: 'boom' }));
    return;
  }
  bgDark(t); const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', RDC, .45); dim(.55);
  pop(t, w15('suite'), 'LA SUITE', CX, 560, SWM({ size: 48, color: GO }));
  pop(t, w15('partie'), 'PARTIE 4 : LA RÉVOLUTION', CX, 680, SWB({ size: 92 })); seriesBar(t, w15('partie'), 4, 900);
});
scene(w16('quel') - .05, END, t => ctaScene(t, 's16', tt => { bgDark(tt);
  const L = [['hidalgo', 'HIDALGO'], ['juarez', 'JUÁREZ'], ['santaanna', 'SANTA ANNA'], ['maximilien', 'MAXIMILIEN'], ['diaz', 'DÍAZ']].map(([k, s]) => [has([k, k + '_l', k === 'maximilien' ? 'maximilian_l' : k]), s]).filter(r => r[0]).slice(0, 4);
  L.forEach(([n, s], i) => { const x = CX + (i - (L.length - 1) / 2) * 250; card(n, tt, w16('quel') + i * .12, x, 640, 230, 300, GO); txt(s, x, 975, Object.assign({ font: 'anton', size: 30, color: GO }, SH)); }); },
  'HIDALGO ? JUÁREZ ? SANTA ANNA ?', 'DIS-LE EN COMMENTAIRE 💬', 'quel', 'marqué', ['personnage']));
scene(END, DUR + 1, t => subscribeEnd(t, END, { acc: GO, footer: 'HISTOIRE DU MEXIQUE · PARTIE 3/4' }), { sfx: false });

imp(w2('mexique'), 10, null); imp(w1('fusillé'), 12, null); imp(w4('fusillé'), 10, null); imp(w9('moitié'), 12, 'boom'); imp(w12('fusillé'), 14, null); imp(w15('exploser'), 16, 'rumble'); imp(w8('tombe'), 10, null);
