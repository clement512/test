import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../../src/moteur/calculs.js';
import { HEURE, MINUTE, JOUR } from '../../src/donnees/regles.js';

const pres = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol + 1e-9, `${a} au lieu de ${b}`);

test('peine : un an par 500 000 $, plafond à 40, dette en plus', () => {
  assert.equal(c.anneesPour(0).total, 0);
  assert.equal(c.anneesPour(499_999).base, 0);
  assert.equal(c.anneesPour(500_000).base, 1);
  assert.equal(c.anneesPour(19_999_999).base, 39);
  assert.equal(c.anneesPour(20_000_000).base, 40);
  assert.equal(c.anneesPour(90_000_000).base, 40);
  assert.equal(c.anneesPour(90_000_000, true).total, 50);
  assert.equal(c.anneesPour(-5).base, 0);
  assert.equal(c.resteAvantAnnee(1_200_000), 300_000);
  assert.equal(c.resteAvantAnnee(20_000_000), 0);
});

test('récompenses et serveurs restants', () => {
  assert.equal(c.prochaineRecompense(0).annees, 5);
  assert.equal(c.prochaineRecompense(5).annees, 15);
  assert.equal(c.prochaineRecompense(5000), null);
  assert.equal(c.serveursRestants(0), 20);
  assert.equal(c.serveursRestants(799), 1);
  assert.equal(c.serveursRestants(900), 0);
});

test('prix : bonus de Notoriété par acheteur', () => {
  assert.equal(c.prix(50_000, 'r', 1), 50_000);
  assert.equal(c.prix(50_000, 'r', 5), 75_000);
  assert.equal(c.prix(500_000, 'c', 5), 625_000);
  assert.equal(c.prix(20_000, 'c', 4), 23_000);
  assert.equal(c.prix(1000, 'r', 99), 1500);
  assert.equal(c.prix(1000, 'r', undefined), 1000);
});

test('culture : durées et revenus des guides', () => {
  const nue = c.culture({ nbTables: 1, plants: { P: 6 } });
  assert.equal(nue.places, 6);
  assert.equal(nue.parHeure, 72_000);
  assert.equal(nue.duree, HEURE);
  const pleine = c.culture({ nbTables: 6, plants: { P: 36 } });
  assert.equal(pleine.parHeure, 432_000);
  assert.equal(c.culture({ nbTables: 6, plants: { P: 36 }, notoriete: 5 }).parHeure, 648_000);
  const vent = c.culture({ nbTables: 1, ventilateurs: 1, plants: { P: 6 } });
  pres(vent.duree / MINUTE, 53.6);
  const tout = c.culture({ nbTables: 1, ventilateurs: 1, pompes: 1, lampes: 1, plants: { L: 6 } });
  pres(tout.duree / MINUTE, 40);
  pres(tout.parHeure, 6 * 3 * 8000 * 1.5);
});

test('culture : les meilleurs plants vont sur la table la plus rapide, le surplus est signalé', () => {
  const r = c.culture({ nbTables: 2, ventilateurs: 1, plants: { P: 6, L: 6, E: 3 } });
  assert.equal(r.enTrop, 3);
  assert.equal(r.libres, 0);
  // 6 L sur la table ventilée, puis 3 E et 3 P sur l'autre.
  pres(r.parHeure, 6 * 24_000 * 1.12 + 3 * 18_000 + 3 * 12_000);
  assert.equal(c.culture({ nbTables: 0, plants: { P: 2 } }).parHeure, 0);
});

test('planter ou vendre un plant', () => {
  const r = c.planterOuVendre({ rarete: 'P', notoriete: 1, heuresRestantes: 5 });
  pres(r.heuresPourEgaler, 20 / 12);
  assert.equal(r.planter, true);
  assert.equal(c.planterOuVendre({ rarete: 'P', notoriete: 1, heuresRestantes: 1 }).planter, false);
});

test('contrebande et labo', () => {
  assert.equal(c.contrebande({}).parHeure, 50_000);
  pres(c.contrebande({ etiquettes: 1 }).duree / MINUTE, 26.09);
  const l = c.labo({ niveau: 0 });
  assert.equal(l.cristauxParHeure, 4);
  assert.equal(l.reactifsParHeure, 1);
  pres(l.valeurCristal, 0.7 * 30_000 + 0.25 * 45_000 + 0.05 * 75_000);
});

test('blanchiment : retrouve les valeurs relevées et reste croissant', () => {
  const min = (s, b) => c.dureeBlanchiment(s, b) / MINUTE;
  pres(min(1_000_000, 0), 964);
  pres(min(500_000, 0.15), 456);
  pres(min(100_000, 0.9), 59);
  pres(min(5_000_000, 0.9), 2439);
  let avant = 0;
  for (const s of [1_000, 50_000, 100_000, 300_000, 700_000, 2_000_000, 9_000_000]) {
    const t = min(s, 0.3);
    assert.ok(t > avant && Number.isFinite(t), `${s}`);
    avant = t;
  }
  assert.ok(min(1_000_000, 0.5) < min(1_000_000, 0.15));
  assert.equal(c.dureeBlanchiment(0), 0);
  pres(c.dureeBlanchiment(1_000_000, 0, 0.5) / MINUTE, 482);
});

test('blanchiment : somme maximale dans un temps donné', () => {
  const s = c.blanchissableEn(16 * HEURE, 0);
  assert.ok(s > 950_000 && s <= 1_000_000, `${s}`);
  assert.equal(c.blanchissableEn(0), 0);
});

test('raid : calculé depuis la durée de vie du serveur', () => {
  const t = 1_800_000_000_000;
  assert.equal(c.raidDepuisAge({ jours: 4, heures: 2 }, t), t + 7 * JOUR - 4 * JOUR - 2 * HEURE);
  assert.equal(c.raidDepuisAge({ jours: 7 }, t), t);
  assert.equal(c.raidDepuisAge({ jours: 99 }, t), t);
});

test('heures de jeu : jamais plus que le temps réel', () => {
  const t = 1_800_000_000_000;
  assert.equal(c.heuresDeJeu(null, t, 3), null);
  assert.equal(c.heuresDeJeu(t - 1, t, 3), 0);
  assert.equal(c.heuresDeJeu(t + 2 * HEURE, t, 24), 2);
  assert.equal(c.heuresDeJeu(t + 6 * JOUR, t, 3), 18);
  for (const h of [0.1, 0.5, 1, 5, 20, 100]) assert.ok(c.heuresDeJeu(t + h * HEURE, t, 8) <= h);
});

test('prochaine ouverture : toujours dans les 24 h', () => {
  const t = Date.UTC(2026, 11, 25, 18, 0);
  assert.equal(c.prochaineOuverture(17, t), Date.UTC(2026, 11, 26, 17));
  assert.equal(c.prochaineOuverture(19, t), Date.UTC(2026, 11, 25, 19));
});
