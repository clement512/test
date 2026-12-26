import test from 'node:test';
import assert from 'node:assert/strict';
import { cadre, lireBillets, lireEcran, montant } from '../../src/moteur/lecture.js';
import { ouvrir } from '../ecrans/ouvrir.js';

// Les écrans de tests/ecrans sont des maquettes aux cotes du jeu, dessinées par outils/chiffres/ecrans.py.
const lu = (nom) => {
  const img = ouvrir(nom);
  return { ...lireEcran(img), billets: lireBillets(img) };
};

test('un montant mal formé est refusé, jamais deviné', () => {
  for (const [texte, n] of [['$0', 0], ['$12.694', 12_694], ['4.141.691', 4_141_691], ['$8.169.600', 8_169_600]]) assert.equal(montant(texte), n);
  for (const t of ['', '$', '$1234', '12.34', '$1.2345', '$012', '$.500', '1..000', '$1.000.', '#', '$1.000#']) assert.equal(montant(t), null, t);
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
  assert.deepEqual(lu('ville'), { fenetre: null, sac: null, zone: 'ville', billets: 0 });
  assert.deepEqual(lu('desert'), { fenetre: null, sac: null, zone: 'desert', billets: 0 });
  assert.deepEqual(lu('menu'), { fenetre: null, sac: null, zone: null, billets: 0 });
  // Un écran noir, comme quand le plein écran exclusif refuse la capture.
  const noir = { l: 1920, h: 1080, d: new Uint8Array(1920 * 1080 * 4) };
  assert.deepEqual(lireEcran(noir), { fenetre: null, sac: null, zone: null });
});
