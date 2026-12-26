import test from 'node:test';
import assert from 'node:assert/strict';
import { cadre, endroitsCaches, lireEcran, montant, separer, toutNoir } from '../../src/moteur/lecture.js';
import { ouvrir } from '../ecrans/ouvrir.js';

// Les écrans de tests/ecrans sont des maquettes aux cotes du jeu, dessinées par outils/chiffres/ecrans.py.
const lu = (nom) => lireEcran(ouvrir(nom));

/** La même image à une autre définition, lissée comme le ferait un écran plus grand ou plus petit. */
function redessiner({ l, h, d }, H) {
  const L = Math.round((l * H) / h);
  const r = new Uint8Array(L * H * 4);
  const reperes = (n, N) => Array.from({ length: N }, (_, i) => {
    const u = Math.max(0, ((i + 0.5) * n) / N - 0.5);
    return { de: Math.floor(u), a: Math.min(n - 1, Math.floor(u) + 1), part: u % 1 };
  });
  const colonnes = reperes(l, L);
  let p = 0;
  for (const y of reperes(h, H)) for (const x of colonnes) for (let k = 0; k < 4; k++) {
    const haut = d[(y.de * l + x.de) * 4 + k] * (1 - x.part) + d[(y.de * l + x.a) * 4 + k] * x.part;
    const bas = d[(y.a * l + x.de) * 4 + k] * (1 - x.part) + d[(y.a * l + x.a) * 4 + k] * x.part;
    r[p++] = Math.round(haut * (1 - y.part) + bas * y.part);
  }
  return { l: L, h: H, d: r };
}

test('un montant mal formé est refusé, jamais deviné', () => {
  for (const [texte, n] of [['$0', 0], ['$12.694', 12_694], ['4.141.691', 4_141_691], ['$8.169.600', 8_169_600]]) assert.equal(montant(texte), n);
  for (const t of ['', '$', '$1234', '12.34', '$1.2345', '$012', '$.500', '1..000', '$1.000.', '#', '$1.000#']) assert.equal(montant(t), null, t);
});

test('un signe lu deux fois au même endroit ne compte qu’une fois', () => {
  const texte = (...signes) => separer(signes.map(([c, x, sur]) => ({ c, x, sur }))).map((s) => s.c).join('');
  assert.equal(texte(['$', 0, 0.9], ['5', 11, 0.9], ['3', 13, 0.7], ['0', 22, 0.9]), '$50');
  assert.equal(texte(['$', 0, 0.9], ['5', 11, 0.7], ['3', 13, 0.9], ['0', 22, 0.9]), '$30');
  assert.equal(texte(['1', 0, 0.9], ['.', 7, 0.9], ['0', 13, 0.9]), '1.0', 'un point tout proche reste un signe');
});

test('le cadre du jeu : 16:9 au plus, collé à droite, centré en hauteur', () => {
  assert.deepEqual(cadre(1920, 1080), { s: 1, gauche: 0, droite: 1920, milieu: 540 });
  const large = cadre(3440, 1440);
  assert.ok(large.gauche > 400 && large.droite < 3040, 'en ultra-large, les bords restent vides');
  const haut = cadre(1440, 1080);
  assert.ok(haut.gauche === 0 && haut.droite === 1440, 'en 4:3, tout l’écran sert');
});

test('le sac : total, billets et zone', () => {
  assert.deepEqual(lu('sac-ville'), { fenetre: 'sac', sac: 12_694, zone: 'ville', billets: 2_344 });
  assert.deepEqual(lu('sac-riche'), { fenetre: 'sac', sac: 51_844, zone: 'ville', billets: 51_844 });
  assert.deepEqual(lu('sac-4-3'), { fenetre: 'sac', sac: 1_325_344, zone: 'ville', billets: 159_621 });
});

test('les mêmes montants, du 900p au 1800p', () => {
  for (const nom of ['sac-riche', 'vente', 'bureau', 'blanchiment']) {
    const img = ouvrir(nom);
    for (const H of [900, 1440, 1600, 1800]) assert.deepEqual(lireEcran(redessiner(img, H)), lireEcran(img), `${nom} en ${H}p`);
  }
});

test('dans une case, seul un montant collé à droite compte : le dessin d’un objet ne vaut rien', () => {
  const { l, h, d } = ouvrir('sac-ville');
  // Le « $2.000 » de la case (3e rang, 2e colonne), décalé de 12 pixels vers la gauche.
  const [x0, x1, y0, y1] = [1194, 1264, 394, 419];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const de = (y * l + Math.min(x + 12, x1)) * 4;
    d.copyWithin((y * l + x) * 4, de, de + 4);
  }
  assert.deepEqual(lireEcran({ l, h, d }), { fenetre: 'sac', sac: 12_694, zone: 'ville', billets: 344 });
});

test('la vente : coût, bonus et montant, avant et après la poignée de main', () => {
  assert.deepEqual(lu('vente'), { fenetre: 'vente', cout: 45_000, bonus: 4_500, total: 49_500, sac: 2_344, zone: 'ville', billets: 2_344 });
  assert.deepEqual(lu('vente-apres'), { fenetre: 'vente', cout: 0, bonus: 0, total: 0, sac: 2_344, zone: 'ville', billets: 2_344 });
  const { billets, ...large } = lu('vente-ultralarge');
  assert.deepEqual(large, { fenetre: 'vente', cout: 7_104_000, bonus: 1_065_600, total: 8_169_600, sac: 54_886, zone: 'desert' });
  assert.equal(billets, 0);
});

test('le bureau de blanchiment, dans ses deux onglets', () => {
  assert.deepEqual(lu('bureau'), { fenetre: 'bureau', onglet: 'stock', sale: 923_527, banque: 19_001, propre: null, actif: null, sac: 860, zone: 'desert', billets: 860 });
  assert.deepEqual(lu('blanchiment'), { fenetre: 'bureau', onglet: 'blanchiment', sale: 12_694, banque: 0, propre: 450, actif: true, sac: 860, zone: 'desert', billets: 860 });
  const { sale, banque, sac } = lu('bureau-1440p');
  assert.deepEqual({ sale, banque, sac }, { sale: 6_138_133, banque: 1_000_000, sac: 0 });
});

test('sans fenêtre ouverte, il n’invente rien', () => {
  assert.deepEqual(lu('ville'), { fenetre: null, sac: null, billets: null, zone: 'ville' });
  assert.deepEqual(lu('desert'), { fenetre: null, sac: null, billets: null, zone: 'desert' });
  assert.deepEqual(lu('menu'), { fenetre: null, sac: null, billets: null, zone: null });
  // Un écran noir, comme quand le plein écran exclusif refuse la capture.
  const noir = { l: 1920, h: 1080, d: new Uint8Array(1920 * 1080 * 4) };
  assert.deepEqual(lireEcran(noir), { fenetre: null, sac: null, billets: null, zone: null });
  assert.equal(toutNoir(noir), true);
  assert.equal(toutNoir(ouvrir('menu')), false);
});

test('ce que l’overlay cache au lecteur, selon sa place et sa taille', () => {
  const poser = (x0, y0, l, h) => ({ x0, y0, x1: x0 + l, y1: y0 + h });
  assert.deepEqual(endroitsCaches(poser(1604, 16, 300, 260), 1920, 1080), [], 'sa place d’origine ne gêne pas');
  assert.deepEqual(endroitsCaches(poser(1446, 24, 450, 390), 1920, 1080), ['sac'], 'agrandi par Windows à 150 %, si');
  assert.deepEqual(endroitsCaches(poser(24, 24, 300, 260), 1920, 1080), ['carte']);
  assert.deepEqual(endroitsCaches(poser(24, 780, 450, 290), 1920, 1080), [], 'en bas à gauche, jamais');
  assert.deepEqual(endroitsCaches(poser(3124, 16, 300, 260), 3440, 1440), []);
});
