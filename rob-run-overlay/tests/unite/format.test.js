import test from 'node:test';
import assert from 'node:assert/strict';
import { montant, court, lireMontant, chrono, duree, normaliser, pluriel } from '../../src/moteur/format.js';

const n = (s) => s.replace(/\u00A0/g, ' ');

test('montants affichés', () => {
  assert.equal(n(montant(1_234_567)), '1 234 567 $');
  assert.equal(n(montant(NaN)), '– $');
  assert.equal(n(court(950)), '950 $');
  assert.equal(n(court(1_500)), '1,5 k$');
  assert.equal(n(court(35_000)), '35 k$');
  assert.equal(n(court(999_499)), '999 k$');
  assert.equal(n(court(999_500)), '1 M$');
  assert.equal(n(court(1_230_000)), '1,23 M$');
  assert.equal(n(court(20_000_000)), '20 M$');
  assert.equal(n(court(-40_000)), '−40 k$');
});

test('montants tapés vite', () => {
  const cas = {
    '1,2M': 1_200_000, '1.2 m': 1_200_000, '350k': 350_000, '1 200 000': 1_200_000, '1.200.000 $': 1_200_000,
    '1,200,000': 1_200_000, '1.200': 1_200, '1,5': 2, '12': 12, '0': 0, '1,200M': 1_200_000, '1.200,50': 1_201, '75 000$': 75_000, ',5M': 500_000,
  };
  for (const [t, v] of Object.entries(cas)) assert.equal(lireMontant(t), v, t);
  for (const t of ['', 'abc', '-5', '1k2', '12.34.5', '1e9', null, undefined, '999999999999999']) assert.equal(lireMontant(t), null, String(t));
});

test('durées', () => {
  assert.equal(chrono(65_000), '1:05');
  assert.equal(chrono(3_725_000), '1:02:05');
  assert.equal(chrono(-4), '0:00');
  assert.equal(chrono(400), '0:01');
  assert.equal(n(duree(12 * 60_000)), '12 min');
  assert.equal(n(duree(185 * 60_000)), '3 h 05');
  assert.equal(n(duree(52 * 3_600_000)), '2 j 4 h');
  assert.equal(duree(10), 'moins d’une minute');
  assert.equal(duree(Infinity), '–');
});

test('textes', () => {
  assert.equal(normaliser('Clé de Coffre (verte) — Œuf'), 'cle de coffre verte oeuf');
  assert.equal(n(pluriel(1, 'an')), '1 an');
  assert.equal(n(pluriel(1200, 'an')), '1 200 ans');
});
