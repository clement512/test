// ===== HISTOIRE DU MEXIQUE · PARTIE 1/4 : AVANT LES ESPAGNOLS (≈ 2 min 30) =====
const END = w14('et', 2) - .05; window.DUR = END + 4.35;
FX_GRAIN = .05; FX_VIGN = .42;
const FIT = (o = {}) => Object.assign({ mode: 'fit', fw: .86, z0: 1, z1: 1.06, cy: 900, filter: 'saturate(1) contrast(1.06) brightness(.9)', bg: '#0b0d12' }, o);

useHud([[w3('il') - .05, 'I', 'LES PREMIERS PEUPLES'], [w6('au') - .05, 'II', 'LES MAYAS'], [w8('au') - .05, 'III', 'LES AZTÈQUES'], [w14('la') - .05, '', '']], GO);

// ===== 0. ACCROCHE : Tenochtitlan reconstituée, textes visibles dès la 1re image =====
scene(0, w2('voici') - .05, t => {
  photo('tenoch2', t, -.5, 8.6, { z0: 1.0, z1: 1.16, px0: -.35, px1: .25, filter: 'saturate(1.1) contrast(1.06) brightness(.82)' });
  topShade(.92, 640); shade(1240, .93);
  dateTag(t, -1, 'TENOCHTITLAN · 1519', { y: 330, sfx: false });
  txt('UNE VILLE BÂTIE SUR UN LAC', CX, 450, SW({ size: 66 }));
  pop(t, w1('deux'), '≈ 200 000 HABITANTS', CX, 990, SWB({ size: 104, color: GO, sfx: 'impact' }));
  bars(t, w1('plus') - .1, [['TENOCHTITLAN', 200000, GO], ['SÉVILLE, 1re VILLE D’ESPAGNE', 50000, '#cfd6e4']], 140, 1130, 640, { h: 54, gap: 74, ls: 32, stagger: .25, fmt: n => '≈ ' + fmtN(n) });
  cap(t, w1('plus'), 'ESTIMATIONS · RECONSTITUTION NUMÉRIQUE : THOMAS KOLE', 1380);
});
scene(w2('voici') - .05, w3('il') - .05, t => titleScene(t, 's2', 1, 'AVANT LES ESPAGNOLS',
  tt => pic(['sunstone', 'sunstone_l'], tt, w2('voici') - .05, 5, { z0: 1.1, z1: 1.2, filter: 'saturate(1) contrast(1.1) brightness(.6)' },
    t2 => { const pr = cam(CAM.mex), path = drawMap(pr); hiC(path, 'Mexico', GOC, .9); })), { sfx: 'drums', db: -2 });

// ===== I. LES PREMIERS PEUPLES =====
scene(w3('il') - .05, w4('vers') - .05, t => {
  const tw = w3("aujourd'hui") - .05;
  if (t < w3('elle') - .05) {
    const z = eio(prog(t, w3('il'), 1.8)), pr = camL([-101, 23, 1300, 900], [-99.6, 19.2, 4600, 900], z), path = drawMap(pr);
    hiC(path, 'Mexico', GOC, .3);
    if (t > w3('sud')) city(pr, 'balsas', t, 'VALLÉE DU BALSAS', { dy: 64, size: 40 });
    dateTag(t, w3('neuf'), 'IL Y A ≈ 9 000 ANS');
    pop(t, w3('paysans'), 'DES PAYSANS', CX, 1180, SW({ size: 70 }));
    pop(t, w3('herbe'), 'DOMESTIQUENT UNE HERBE SAUVAGE', CX, 1290, SWB({ size: 70, color: GO }));
  } else if (t < tw) {
    pic(['maize', 'm_aztec'], t, w3('elle') - .05, 3, has('maize') ? { z0: 1.05, z1: 1.14, filter: 'saturate(1) contrast(1.08) brightness(.7)' } : FIT({ top: .9, sb: 1300 }));
    pop(t, w3('elle'), 'LE TÉOSINTE…', CX, 330, SW({ size: 64, color: '#cfd6e4' }));
    pop(t, w3('maïs'), '… DEVIENT LE MAÏS', CX, 450, SWB({ size: 104, color: GO, sfx: 'impact' }));
    if (!has('maize')) cap(t, w3('elle'), 'SCULPTURE AZTÈQUE : HOMME PORTANT DU MAÏS', 1330);
  } else {
    const pr = cam(CAM.world), path = drawMap(pr), p = prog(t, tw, 2.2);
    ['Mexico', 'United States of America', 'China', 'Brazil', 'Argentina', 'Ukraine', 'India'].forEach((n, i) => hiC(path, n, i ? GRC : GOC, eo(clamp(p * 7 - i))));
    route(pr, [LL.mexico, [-40, 30], [10, 45]], eio(prog(t, tw, 1.6)), GO, 5, { dash: [14, 10] });
    route(pr, [LL.mexico, [-150, 30], [116, 39]], eio(prog(t, tw + .3, 1.6)), GO, 5, { dash: [14, 10] });
    topShade(.85, 560); shade(1330, .9);
    pop(t, w3('céréale'), 'LA CÉRÉALE', CX, 330, SW({ size: 66 }));
    pop(t, w3('produite'), 'LA PLUS PRODUITE AU MONDE', CX, 440, SWB({ size: 86, color: GR }));
    tag(t, tw + .25, 'NÉE AU MEXIQUE', CX, 1290, GOC, { size: 50 });
  }
}, { sfx: 'paper' });

scene(w4('vers') - .05, w5('plus') - .05, t => {
  const ts = w4('ils') - .05;
  if (t < ts) {
    const z = eio(prog(t, w4('vers'), 1.6)), pr = camL(CAM.mex, [-94.6, 18.4, 5200, 880], z), path = drawMap(pr);
    hiC(path, 'Mexico', GOC, .22);
    growZone(pr, path, POLY.olmec, JDC, prog(t, w4('golfe') - .2, .9), LL.sanlorenzo, { r: 700 });
    if (t > w4('golfe')) lbl(pr, [-94.2, 19.6], 'GOLFE DU MEXIQUE', { size: 38, color: '#7fc4ff' });
    if (t > w4('olmèques')) { city(pr, 'sanlorenzo', t, 'SAN LORENZO', { dy: 60, size: 34, col: JD }); city(pr, 'laventa', t, 'LA VENTA', { dy: -52, size: 34, col: JD }); }
    dateTag(t, w4('mille'), '≈ 1200 AV. J.-C.');
    tag(t, w4('olmèques') + .45, 'LA PREMIÈRE GRANDE CIVILISATION', CX, 1130, JDC, { size: 40 });
    pop(t, w4('olmèques'), 'LES OLMÈQUES', CX, 1260, SWB({ size: 130, color: JD }));
  } else {
    const n = pic(['olmec', 'm_olmec'], t, ts, 4.6, has('olmec') ? { z0: 1.0, z1: 1.1, py0: -.15, py1: .05, filter: 'saturate(1) contrast(1.1) brightness(.72)' } : FIT());
    pop(t, w4('têtes'), 'TÊTES COLOSSALES', CX, 330, SWB({ size: 100, color: JD }));
    pop(t, w4('basalte'), 'SCULPTÉES DANS LE BASALTE', CX, 450, SWM({ size: 42 }));
    if (t > w4('hautes') - .05) { dim(.25); person(170, 1330, 410, eo(prog(t, w4('hautes'), .4))); txt('1,75 M', 170, 880, Object.assign({ font: 'anton', size: 40, color: '#fff', alpha: eo(prog(t, w4('hautes'), .4)) }, SH)); }
    ruler(t, w4('hautes'), 930, 1330, 233, 3, '≈ 3 M', JD);
    if (n === 'olmec') cap(t, ts, 'TÊTE COLOSSALE DE SAN LORENZO', 1395);
  }
});

scene(w5('plus') - .05, w6('au') - .05, t => {
  const tb = w5('avec') - .05, tc = w5('des') - .05;
  if (t < tb) {
    const z = eio(prog(t, w5('plus'), 1.6)), pr = camL([-96, 18.8, 3000, 900], [-98.9, 19.6, 11000, 900], z), path = drawMap(pr);
    hiC(path, 'Mexico', GOC, .2);
    if (t > w5('hauts')) { lake(pr, prog(t, w5('hauts'), .5)); city(pr, 'teoti', t, 'TEOTIHUACAN', { dy: -54, size: 40, col: OR }); }
    pop(t, w5('plateaux'), 'SUR LES HAUTS PLATEAUX', CX, 340, SW({ size: 64 }));
    pop(t, w5('métropole'), 'UNE MÉTROPOLE GÉANTE', CX, 1200, SWB({ size: 96, color: OR }));
    tag(t, w5('géante'), '≈ 100 000 HABITANTS VERS L’AN 500', CX, 1310, ORC, { size: 40 });
  } else if (t < tc) {
    const n = pic(['sol', 'teoti', 'teoti_l'], t, tb, 6, { z0: 1.04, z1: 1.16, filter: 'saturate(1.05) contrast(1.08) brightness(.7)' }, tt => {
      bgDark(tt, ORC); glow(CX, 600, 520, rgba(ORC, .35)); pyramid(CX, 1150, 900, 560, prog(tt, tb, 1.6), ORC); });
    pop(t, w5('pyramide'), 'LA PYRAMIDE DU SOLEIL', CX, 330, SWB({ size: 92, color: OR }));
    counter(t, w5('soixante') - .2, .7, 0, 60, CX, 460, { pre: '+ DE ', suf: ' MÈTRES', size: 80 });
    stamp(t, w5('abandonnée'), 'ABANDONNÉE', CX, 1220, { color: RD, size: 96 });
    if (t > w5('abandonnée')) dateTag(t, w5('abandonnée') + .25, '≈ 550 APR. J.-C.', { y: 1340, sfx: false });
  } else {
    pic(['teoti', 'sol', 'teoti_l'], t, tc, 5.5, { z0: 1.12, z1: 1.04, px0: .2, px1: -.1, filter: 'saturate(.9) sepia(.25) contrast(1.1) brightness(.62)' }, tt => pic('m_teoti', tt, tc, 5.5, FIT()));
    pop(t, w5('aztèques'), 'DES SIÈCLES PLUS TARD, LES AZTÈQUES LA NOMMENT', CX, 330, SW({ size: 44 }));
    pop(t, w5('teotihuacan'), 'TEOTIHUACAN', CX, 1150, SWB({ size: 130, color: OR }));
    pop(t, w5('cité'), '« LA CITÉ DES DIEUX »', CX, 1290, SWS({ size: 78 }));
  }
}, { sfx: 'paper' });

// ===== II. LES MAYAS =====
scene(w6('au') - .05, w7('vers') - .05, t => {
  const tb = w6('ils') - .05;
  if (t < tb) {
    const z = eio(prog(t, w6('au'), 1.6)), pr = camL(CAM.meso, [-90.2, 18.4, 4300, 900], z), path = drawMap(pr);
    hiC(path, 'Mexico', GOC, .18);
    growZone(pr, path, POLY.maya, JDC, prog(t, w6('mayas') - .1, 1), LL.calakmul, { r: 900 });
    ['calakmul', 'tikal', 'uxmal', 'copan'].forEach((k, i) => { if (t > w6('dizaines') + i * .15) dot(pr, LL[k], t, JD, 9); });
    if (t > w6('palenque')) city(pr, 'palenque', t, 'PALENQUE', { col: GO, dy: 56 });
    if (t > w6('chichén')) city(pr, 'chichen', t, 'CHICHÉN ITZÁ', { col: GO, dy: -52 });
    pop(t, w6('mayas'), 'LES MAYAS', CX, 330, SWB({ size: 130, color: JD }));
    pop(t, w6('dizaines'), 'DES DIZAINES DE CITÉS', CX, 1290, SW({ size: 72 }));
  } else {
    const n = pic(['chichen', 'chichen_l', 'palenque', 'palenque_l'], t, tb, 5.5, { z0: 1.05, z1: 1.16, filter: 'saturate(1) contrast(1.08) brightness(.62)' }, tt => pic('m_maya', tt, tb, 5.5, FIT({ fw: .7, cy: 820 })));
    pop(t, w6("l'écriture"), "L'ÉCRITURE LA PLUS COMPLÈTE", CX, 330, SWB({ size: 80, color: JD }));
    pop(t, w6('amériques'), 'DES AMÉRIQUES', CX, 430, SW({ size: 60 }));
    if (t > w6('zéro') - .05) { const a = eo(prog(t, w6('zéro') - .05, .3)); X.save(); X.globalAlpha = a; X.fillStyle = 'rgba(6,8,12,.75)'; roundRect(CX - 400, 1010, 800, 170, 30); X.fill(); X.restore();
      [0, 1, 5, 13, 19].forEach((v, i) => mayaNum(v, CX - 320 + i * 160, 1080, 56, a * eo(prog(t, w6('zéro') + i * .1, .3)), i ? '#fff' : GO));
      txt('0', CX - 320, 1150, { font: 'anton', size: 30, color: GO, alpha: a }); [1, 5, 13, 19].forEach((v, i) => txt(String(v), CX - 160 + i * 160, 1150, { font: 'anton', size: 30, color: '#cfd6e4', alpha: a })); }
    tag(t, w6('zéro'), 'ILS UTILISENT LE ZÉRO', CX, 1240, GOC, { size: 44 });
    tag(t, w6('vénus'), 'ILS PRÉDISENT LES CYCLES DE VÉNUS', CX, 1330, JDC, { size: 40 });
    if (n === 'm_maya') cap(t, tb, 'VASE MAYA ORNÉ DE GLYPHES (600–1000)', 1395);
  }
}, { sfx: 'paper' });
scene(w7('vers') - .05, w8('au') - .05, t => {
  const pr = cam([-90.2, 18.4, 4300, 900]), path = drawMap(pr), back = prog(t, w7('mais'), .6);
  hiC(path, 'Mexico', GOC, .18);
  const fade = prog(t, w7('abandonnées'), .8);
  zone(pr, path, POLY.maya, back > 0 ? GRC : JDC, 1 - fade * .75 * (1 - back));
  ['palenque', 'calakmul', 'tikal', 'copan', 'uxmal', 'chichen'].forEach(k => dot(pr, LL[k], t, fade > .5 && back < .5 ? GY : JD, 9));
  dateTag(t, w7('neuf'), '≈ 900 APR. J.-C.');
  if (t < w7('mais') - .05) stamp(t, w7('abandonnées'), 'CITÉS ABANDONNÉES', CX, 1060, { color: RD, size: 70 });
  if (t > w7('abandonnées') + .3 && t < w7('mais')) ['SÉCHERESSES ?', 'GUERRES ?', 'SURPOPULATION ?'].forEach((s, i) => pop(t, w7('abandonnées') + .35 + i * .25, s, CX, 1200 + i * 62, SWM({ size: 42, color: '#fff', sfx: 'pop' })));
  pop(t, w7('disparu'), "LES MAYAS N'ONT PAS DISPARU", CX, 1180, SWB({ size: 78, color: GR }));
  tag(t, w7('millions'), 'DES MILLIONS PARLENT ENCORE UNE LANGUE MAYA', CX, 1300, GRC, { size: 36 });
});

// ===== III. LES AZTÈQUES =====
scene(w8('au') - .05, w9('tenochtitlan') - .05, t => {
  const tb = w8('selon') - .05, tc = w8('ils') - .05, td = w8('cet') - .05;
  if (t < tb) {
    const z = eio(prog(t, w8('vallée') - .3, 1.6)), pr = camL([-102.5, 23.2, 1900, 900], [-99.05, 19.5, 26000, 900], z), path = drawMap(pr);
    hiC(path, 'Mexico', GOC, .2 * (1 - z));
    lake(pr, z);
    route(pr, [[-105.5, 26.5], [-102.6, 22.6], [-100.2, 20.4], LL.mexico], eio(prog(t, w8('venu'), 1.6)) * (1 - z * .999), GO, 7, { dash: [18, 12] });
    if (t > w8('venu') && z < .3) lbl(pr, [-105.5, 26.5], 'AZTLAN ? (LÉGENDAIRE)', { dy: -50, size: 32, color: '#cfd6e4' });
    if (z > .7) lbl(pr, [-99.02, 19.62], 'LAC TEXCOCO', { size: 40, color: '#9fd3ff' });
    dateTag(t, w8('treizième'), 'XIIIe SIÈCLE');
    pop(t, w8('vallée'), 'LA VALLÉE DE MEXICO', CX, 470, SW({ size: 62, out: w8('mexicas') - .1 }));
    pop(t, w8('mexicas'), 'LES MEXICAS', CX, 1180, SWB({ size: 130, color: GO }));
    pop(t, w8('aztèques'), '… QU’ON APPELLERA LES AZTÈQUES', CX, 1300, SW({ size: 56 }));
  } else if (t < tc) {
    pic(['mendoza'], t, tb, 6.5, { z0: 1.0, z1: 1.12, filter: 'saturate(1) contrast(1.06) brightness(.6)' }, tt => { bgDark(tt, GOC); glow(CX, 900, 700, rgba(MXGC, .18)); });
    pop(t, w8('légende'), 'SELON LA LÉGENDE', CX, 340, SWM({ size: 46, color: GO }));
    if (!has('mendoza')) { const k = (t * .7) % 1; X.save(); X.strokeStyle = rgba(GOC, .5 * (1 - k)); X.lineWidth = 3; X.beginPath(); X.arc(CX, 900, 200 + k * 260, 0, 7); X.stroke(); X.restore(); }
    say(t, 's8', ['leur', 2], 'signe', CX, 560, { size: 58, color: '#cfd6e4' });
    say(t, 's8', ['un', 3], 'serpent', CX, 860, { size: 92, upper: true, hl: ['aigle', 'cactus', 'serpent'], maxW: 900 });
  } else if (t < td) {
    const pr = cam(CAM.valley), path = drawMap(pr); lake(pr, 1);
    lbl(pr, [-99.0, 19.6], 'LAC TEXCOCO', { size: 40, color: '#9fd3ff' });
    if (t > w8('île')) { const [x, y] = pr(LL.mexico); X.save(); X.fillStyle = rgba(GOC, .95); X.shadowColor = GO; X.shadowBlur = 30; X.beginPath(); X.ellipse(x, y, 34, 26, 0, 0, 7); X.fill(); X.restore(); city(pr, 'mexico', t, 'TENOCHTITLAN', { dy: 70, size: 46 }); }
    dateTag(t, w8('mille'), '≈ 1325');
    pop(t, w8('île'), 'SUR UNE ÎLE DU LAC', CX, 1180, SW({ size: 66, out: w8('fondent') - .1 }));
    pop(t, w8('fondent'), 'FONDATION DE LA VILLE', CX, 1180, SWB({ size: 84, color: GO }));
  } else {
    if (has('flag')) pic('flag', t, td, 3, FIT({ fw: .9, cy: 880, filter: 'none' })); else { bgDark(t); flagDraw(t, td, 880, 860); }
    pop(t, w8('drapeau'), 'SUR LE DRAPEAU MEXICAIN', CX, 1290, SWB({ size: 80, color: '#fff' }));
    pop(t, w8('aujourd\'hui'), "AUJOURD'HUI", CX, 420, SWM({ size: 46, color: GO }));
  }
}, { sfx: 'conch', db: -2 });

scene(w9('tenochtitlan') - .05, w10('en') - .05, t => {
  const tm = w9('au') - .05;
  if (t < w9('jardins') - .05 || t >= tm || !has(['chinampa', 'xochimilco'])) photo('tenoch2', t, w9('tenochtitlan') - .05, 13, { z0: 1.35, z1: 1.6, px0: .5, px1: -.3, py0: .1, py1: -.2, filter: 'saturate(1.1) contrast(1.05) brightness(.7)' });
  else photo(has(['chinampa', 'xochimilco']), t, w9('jardins') - .05, 3, { z0: 1.05, z1: 1.14, filter: 'saturate(1.05) contrast(1.08) brightness(.66)' });
  topShade(.85, 640); shade(1250, .92);
  pop(t, w9('tenochtitlan'), 'TENOCHTITLAN', CX, 330, SWB({ size: 120, color: GO, out: tm }));
  pop(t, w9('merveille'), 'UNE MERVEILLE', CX, 450, SWS({ size: 70, out: tm }));
  if (t < tm) { tag(t, w9('chaussées'), 'CHAUSSÉES SUR LE LAC', CX, 1080, GOC, { size: 44 }); tag(t, w9('aqueduc'), 'AQUEDUC', CX, 1180, BLC, { size: 44, ink: '#fff' }); tag(t, w9('jardins'), 'CHINAMPAS : JARDINS FLOTTANTS', CX, 1280, GRC, { size: 44 }); }
  else {
    pop(t, w9('marché'), 'LE GRAND MARCHÉ', CX, 330, SWB({ size: 100, color: GO }));
    pop(t, w9('dizaines'), 'DES DIZAINES DE MILLIERS', CX, 450, SW({ size: 64 }));
    pop(t, w9('jour'), 'DE PERSONNES PAR JOUR', CX, 540, SWM({ size: 40 }));
    tag(t, w9('cacao'), 'CACAO', CX - 260, 1200, '150,90,50', { size: 50, ink: '#fff' });
    tag(t, w9('plumes'), 'PLUMES', CX, 1200, GRC, { size: 50 });
    tag(t, w9('obsidienne'), 'OBSIDIENNE', CX + 280, 1200, '40,40,52', { size: 50, ink: '#fff' });
  }
}, { sfx: 'waves', db: -4 });

scene(w10('en') - .05, w11('pour') - .05, t => {
  const z = eio(prog(t, w10('elle') - .4, 1.3)), pr = camL([-99.05, 19.5, 30000, 900], [-97.5, 18.8, 3600, 880], z), path = drawMap(pr);
  lake(pr, 1 - z * .5);
  const T = [LL.mexico, LL.texcoco, LL.tlacopan].map(ll => pr(ll)), pt = eio(prog(t, w10('triple'), .8));
  if (pt > 0 && z < .9) { X.save(); X.globalAlpha = 1 - z; X.strokeStyle = GO; X.lineWidth = 6; X.shadowColor = GO; X.shadowBlur = 20; X.beginPath(); X.moveTo(...T[0]); X.lineTo(lerp(T[0][0], T[1][0], pt), lerp(T[0][1], T[1][1], pt)); X.moveTo(...T[1]); X.lineTo(lerp(T[1][0], T[2][0], pt), lerp(T[1][1], T[2][1], pt)); X.moveTo(...T[2]); X.lineTo(lerp(T[2][0], T[0][0], pt), lerp(T[2][1], T[0][1], pt)); X.stroke(); X.restore(); }
  if (z < .5) { city(pr, 'mexico', t, 'TENOCHTITLAN', { dy: 60, size: 38 }); if (t > w10('voisines')) { city(pr, 'texcoco', t, 'TEXCOCO', { dy: -50, size: 38 }); city(pr, 'tlacopan', t, 'TLACOPAN', { dy: -50, dx: -60, size: 38 }); } }
  growZone(pr, path, POLY.aztec, GOC, prog(t, w10('grande'), 1.4), LL.mexico, { r: 1600, fa: .55 }); growZone(pr, path, POLY.soconusco, GOC, prog(t, w10('grande') + 1, .8), LL.mexico, { r: 1600, fa: .55 });
  dateTag(t, w10('mille'), '1428');
  pop(t, w10('triple'), 'LA TRIPLE ALLIANCE', CX, 1180, SWB({ size: 100, color: GO, out: w10('soumet') }));
  pop(t, w10('soumet'), "L'EMPIRE AZTÈQUE", CX, 1180, SWB({ size: 104, color: GO }));
  tag(t, w10('tribut'), 'TRIBUT : MAÏS · COTON · CACAO · PLUMES · OR', CX, 1300, GOC, { size: 38 });
}, { sfx: 'drums', db: -2 });

scene(w11('pour') - .05, w12('mais') - .05, t => {
  const tb = w11('depuis') - .05;
  if (t < tb) {
    pic(['templo', 'sunstone', 'sunstone_l'], t, w11('pour') - .05, 7, { z0: 1.05, z1: 1.16, filter: 'saturate(.9) contrast(1.12) brightness(.56)' }, tt => { bgDark(tt, RDC); glow(CX, 760, 460, rgba('255,170,60', .45)); X.save(); X.fillStyle = 'rgba(255,190,90,.9)'; X.shadowColor = '#ffb24a'; X.shadowBlur = 80; X.beginPath(); X.arc(CX, 760, 150, 0, 7); X.fill(); X.restore(); });
    tint(RDC, .25 * prog(t, w11('sang'), .6));
    say(t, 's11', 'le', 'course', CX, 400, { size: 70, upper: true, hl: ['sang'], hlc: RD });
    stamp(t, w11('sacrifices'), 'SACRIFICES HUMAINS', CX, 1160, { color: RD, size: 78 });
    pop(t, w11('culte'), 'AU CŒUR DU CULTE', CX, 1290, SW({ size: 64 }));
  } else {
    pic(['tzompantli'], t, tb, 7, { z0: 1.04, z1: 1.14, filter: 'saturate(.8) contrast(1.1) brightness(.6)' }, tt => {
      bgDark(tt, RDC); const p = prog(tt, w11('tour'), 1.4); X.save();
      for (let r = 0; r < 14; r++) for (let c = 0; c < 12; c++) { if (r / 14 > p) continue; const a = c / 12 * Math.PI, x = CX + Math.cos(a) * 230, y = 1080 - r * 34, s = .55 + .45 * Math.sin(a);
        X.globalAlpha = .35 + .6 * s; X.fillStyle = '#e9e1cf'; X.beginPath(); X.ellipse(x, y, 13 * s + 4, 14, 0, 0, 7); X.fill(); }
      X.restore(); });
    dateTag(t, w11('deux'), 'FOUILLES DEPUIS 2015');
    pop(t, w11('tour'), 'LA TOUR DES CRÂNES (HUEY TZOMPANTLI)', CX, 1180, SW({ size: 52 }));
    counter(t, w11('six') - .3, .8, 0, 600, CX, 1290, { pre: '+ DE ', suf: ' CRÂNES', size: 96, color: RD });
  }
}, { sfx: 'heart', db: 0 });

scene(w12('mais') - .05, w13('en') - .05, t => {
  const pr = cam([-99.2, 19.2, 5200, 880]), path = drawMap(pr);
  zone(pr, path, POLY.aztec, GOC, .7); zone(pr, path, POLY.tarasque, GYC, prog(t, w12('ennemis'), .5));
  if (t > w12('ennemis')) lbl(pr, [-102.4, 19.3], 'PURÉPECHAS', { size: 34, color: '#e6e9f0' });
  if (t > w12('tlaxcala') - .05) { const [x, y] = pr(LL.tlaxcala), p = eo(prog(t, w12('tlaxcala') - .05, .4)); X.save(); X.fillStyle = rgba(RDC, .9); X.shadowColor = RD; X.shadowBlur = 30; X.beginPath(); X.arc(x, y, 46 * p, 0, 7); X.fill(); X.restore(); city(pr, 'tlaxcala', t, 'TLAXCALA', { dy: -70, size: 44, col: RD }); }
  if (t > w12('peuples')) for (let i = 0; i < 14; i++) { const ll = [lerp(-100.5, -95.6, H(i)), lerp(16.6, 21, H(i + 40))]; if (inPoly(ll, POLY.aztec)) { const [x, y] = pr(ll), k = (t * 1.8 + H(i + 9)) % 1; X.save(); X.strokeStyle = rgba(RDC, 1 - k); X.lineWidth = 4; X.beginPath(); X.arc(x, y, 8 + 30 * k, 0, 7); X.stroke(); X.restore(); } }
  pop(t, w12('ennemis'), "L'EMPIRE A DES ENNEMIS", CX, 330, SWB({ size: 88 }));
  stamp(t, w12('jamais'), 'JAMAIS SOUMISE', CX, 1160, { color: RD, size: 80 });
  pop(t, w12('détestent'), 'LE TRIBUT EST DÉTESTÉ', CX, 1300, SW({ size: 70, color: RD }));
}, { sfx: 'swords', db: -4 });

scene(w13('en') - .05, w14('la') - .05, t => {
  const tb = w13('dix-sept') - .05;
  if (t < tb) {
    pic(['moctezuma', 'moctezuma_l'], t, w13('en') - .05, 4, { z0: 1.04, z1: 1.14, py0: -.2, py1: -.1, filter: 'saturate(1) contrast(1.08) brightness(.66)' }, tt => { bgDark(tt, GOC); pic('m_mixtec', tt, w13('en') - .05, 4, FIT({ fw: .55, cy: 840 })); });
    dateTag(t, w13('mille'), '1502');
    pop(t, w13('moctezuma'), 'MOCTEZUMA II', CX, 1180, SWB({ size: 130, color: GO }));
    pop(t, w13('trône'), "SOUVERAIN DE L'EMPIRE AZTÈQUE", CX, 1300, SW({ size: 56 }));
  } else {
    const pr = cam([-89, 20.8, 2300, 860]), path = drawMap(pr); hiC(path, 'Mexico', GOC, .25); hiC(path, 'Cuba', RDC, .45);
    const p = eio(prog(t, w13('onze') - .4, 2.4)), R = [LL.trinidad, [-85.2, 21.6], LL.cozumel, [-91.8, 19.4], LL.veracruz];
    route(pr, R, p, RD, 5, { dash: [14, 10], head: false });
    const n = R.length - 1, seg = Math.min(n - 1, Math.floor(p * n)), q = p * n - seg; ships(pr, [d3.geoInterpolate(R[seg], R[seg + 1])(Math.max(0, q - .25)), d3.geoInterpolate(R[seg], R[seg + 1])(Math.min(1, q))], 1, t > w13('onze') ? 11 : 0, '#fff');
    if (t > w13('côte')) city(pr, 'veracruz', t, 'CÔTE DU GOLFE', { col: RD, dy: 60 });
    lbl(pr, [-79.5, 21.2], 'CUBA (ESPAGNOLE)', { size: 34, color: '#ffb3b9', dy: 60 });
    dateTag(t, w13('dix-sept'), '1519');
    pop(t, w13('onze'), '11 NAVIRES ESPAGNOLS', CX, 1250, SWB({ size: 100, color: RD, sfx: 'cannon' }));
  }
}, { sfx: 'waves' });

// ===== FIN =====
scene(w14('la') - .05, END, t => {
  const bg = tt => { const pr = cam(CAM.meso), path = drawMap(pr); zone(pr, path, POLY.aztec, GOC, .6); zone(pr, path, POLY.maya, JDC, .5); zone(pr, path, POLY.olmec, JDC, .8); };
  if (t < w14('et') - .05) { bg(t); dim(.55); pop(t, w14('suite'), 'LA SUITE', CX, 560, SWM({ size: 48, color: GO }));
    pop(t, w14('partie'), 'PARTIE 2 : LA CONQUÊTE', CX, 680, SWB({ size: 96 })); seriesBar(t, w14('partie'), 2, 900); return; }
  ctaScene(t, 's14', bg, 'OLMÈQUES, MAYAS OU AZTÈQUES ?', 'DIS-LE EN COMMENTAIRE 💬', 'et', 'plus', ['civilisation']);
});
scene(END, DUR + 1, t => subscribeEnd(t, END, { acc: GO, footer: 'HISTOIRE DU MEXIQUE · PARTIE 1/4' }), { sfx: false });

imp(w2('mexique'), 10, null); imp(w5('abandonnée'), 8, null); imp(w11('sacrifices'), 10, null); imp(w12('jamais'), 8, null); imp(w13('onze'), 12, 'boom'); imp(w1('deux'), 7, null);
