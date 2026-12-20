// Miniatures (couvertures) de la série « L'histoire du Mexique » : une par seconde (t = 0.5, 1.5, 2.5, 3.5)
window.DUR = 4; FX_GRAIN = .03; FX_VIGN = .5;
const COV = [
  [['tenoch2'], 'AVANT LES ESPAGNOLS', ['200 000 HABITANTS', 'SUR UN LAC'], GO, { z0: 1.12, z1: 1.12 }],
  [['conquista', 'siege', 'lienzo'], 'LA CONQUÊTE', ['500 ESPAGNOLS', 'CONTRE UN EMPIRE ?'], GO, { z0: 1.1, z1: 1.1 }],
  [['manet', 'execution'], 'LE SIÈCLE DES TEMPÊTES', ['–55 %', 'DE TERRITOIRE'], RD, { z0: 1.15, z1: 1.15, px0: .2, px1: .2 }],
  [['revsoldiers', 'villa'], 'LA RÉVOLUTION', ['1 MILLION', 'DE MORTS'], RD, { z0: 1.1, z1: 1.1 }],
];
COV.forEach(([im, sub, big, col, o], i) => scene(i, i + 1, t => {
  pic(im, 0, 0, 1, Object.assign({ filter: 'saturate(1.05) contrast(1.12) brightness(.62)' }, o), tt => bgDark(tt));
  topShade(.92, 760); shade(1250, .95);
  txt("L'HISTOIRE DU", CX, 300, SW({ size: 70 }));
  txt('MEXIQUE', CX, 455, SWB({ size: 210, color: GO }));
  badge(9, `PARTIE ${i + 1} / 4`, { y: 600, col: GO });
  txt(sub, CX, 690, SWM({ size: 40 }));
  txt(big[0], CX, 1040, SWB({ size: big[0].length > 8 ? 120 : 190, color: col }));
  txt(big[1], CX, 1170, SW({ size: 78 }));
  seriesBar(9, 0, i + 1, 1330);
}, { sfx: false }));
