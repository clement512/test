import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bilan, lirePrix, rentabilite } from '../public/calcul.js';

const e = { prix_bas: 20, prix_median: 50, prix_haut: 80, confiance: 'moyenne' };
const r = { marge: 50, frais: 10, fixes: 5 }; // net = 40, achat max = 26

test('verdict selon le prix demandé', () => {
  assert.deepEqual(rentabilite(e, 26, r), { verdict: 'acheter', revente: 50, net: 40, achatMax: 26, benefice: 14 });
  assert.equal(rentabilite(e, 27, r).verdict, 'negocier');
  assert.equal(rentabilite(e, 40, r).verdict, 'passer');
  assert.equal(rentabilite(e, 55, r).benefice, -15);
});
test('un objet donné (0 €) n’est pas un prix inconnu', () => {
  assert.equal(rentabilite(e, 0, r).verdict, 'acheter');
  assert.equal(rentabilite(e, null, r).verdict, 'sans-prix');
});
test('confiance faible : le calcul part du bas de la fourchette', () => {
  assert.equal(rentabilite({ ...e, confiance: 'faible' }, null, r).revente, 20);
});
test('sans prix de revente, aucun conseil d’achat', () => {
  assert.equal(rentabilite({ prix_bas: null, prix_median: null, prix_haut: null }, 5, r).verdict, 'inconnu');
});
test('valeur inférieure aux frais : achat max à zéro', () => {
  const c = rentabilite({ ...e, prix_median: 3 }, 1, r);
  assert.equal(c.achatMax, 0);
  assert.equal(c.verdict, 'passer');
  assert.equal(rentabilite({ ...e, prix_median: 3 }, null, r).verdict, 'passer');
});
test('lecture des prix saisis', () => {
  assert.equal(lirePrix('12,50 €'), 12.5);
  assert.equal(lirePrix('1 200'), 1200);
  assert.equal(lirePrix('0'), 0);
  for (const v of ['', 'abc', '-3', '1,2,3']) assert.equal(lirePrix(v), null);
});
test('bilan', () => {
  assert.deepEqual(bilan([
    { statut: 'repere', paye: 99 }, { statut: 'achete', paye: 10.1 }, { statut: 'achete', paye: 0.2 }, { statut: 'vendu', paye: 5, vendu: 30 },
  ]), { investi: 10.3, gagne: 25 });
});
