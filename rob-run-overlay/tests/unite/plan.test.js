import test from 'node:test';
import assert from 'node:assert/strict';
import { etatInitial, reduire } from '../../src/moteur/etat.js';
import { faireLePlan, chaine, classerAchats, coutSuivant, revenuEstime, hypotheses, bonusCompteuses, blanchimentAvantRaid } from '../../src/moteur/plan.js';
import { HEURE, JOUR, MINUTE } from '../../src/donnees/regles.js';

const T = 1_800_000_000_000;
const avec = (f) => { const e = etatInitial(); e.serveur.raidAt = T + 6 * JOUR; f?.(e); return e; };

test('chaîne de prérequis : dans l’ordre, sans doublon', () => {
  assert.deepEqual(chaine('usb', {}), ['terrain1', 'terrain2', 'camera1', 'tablette', 'usb'].filter(Boolean));
  assert.deepEqual(chaine('usb', { terrain1: 1, terrain2: 1, camera1: 1, tablette: 1 }), ['usb']);
  assert.deepEqual(chaine('table', { terrain1: 1 }), ['culture', 'table']);
});

test('au départ : la caméra d’abord, et combien il manque', () => {
  const p = faireLePlan(avec((e) => { e.argent.liquide = 2_000; }), T);
  assert.equal(p.action.type, 'braquer');
  assert.equal(p.action.vise, 'camera1');
  assert.equal(p.action.manque, 18_000);
  assert.ok(p.action.attente < 0.5);
});

test('dès que l’argent suffit : acheter', () => {
  const p = faireLePlan(avec((e) => { e.argent.liquide = 25_000; }), T);
  assert.equal(p.action.type, 'achat');
  assert.ok(p.action.cout <= 25_000);
});

test('rien à rembourser à la dernière minute : pas d’achat, on braque', () => {
  const p = faireLePlan(avec((e) => { e.argent.liquide = 3_000_000; e.serveur.raidAt = T + 10 * MINUTE; }), T);
  assert.equal(p.action.type, 'braquer');
  assert.equal(p.action.vise, null);
  assert.equal(p.achats.length, 0);
  assert.equal(p.alertes[0].id, 'raid');
  assert.equal(p.alertes[0].niveau, 3);
});

test('classement : trié, coûts et gains cohérents', () => {
  const e = avec((x) => { x.argent.liquide = 500_000; x.possede = { terrain1: 1, camera1: 1 }; });
  const { liste } = classerAchats(e, T);
  assert.ok(liste.length > 5);
  for (let i = 1; i < liste.length; i++) assert.ok(liste[i].score >= liste[i - 1].score);
  for (const x of liste) {
    assert.ok(x.gain >= 1_000 && Number.isFinite(x.score) && x.cout > 0, x.id);
    assert.equal(x.etapes.at(-1), x.id);
    assert.equal(x.cout, x.etapes.reduce((s, id) => s + coutSuivant(id, e.possede), 0));
  }
});

test('écarter un achat écarte aussi tout ce qui en dépend', () => {
  let e = avec((x) => { x.argent.liquide = 25_000; });
  e = reduire(e, { type: 'achat/ignorer', id: 'terrain1' }, T);
  assert.ok(classerAchats(e, T).liste.every((x) => !x.etapes.includes('terrain1')));
  e = reduire(e, { type: 'achat/ignorer', id: 'terrain1' }, T);
  assert.ok(classerAchats(e, T).liste.some((x) => x.etapes.includes('terrain1')));
});

test('raid dans moins de 12 h : un rappel, puis l’urgence dans les 2 dernières heures', () => {
  const p = (h) => faireLePlan(avec((e) => { e.argent.liquide = 5_000_000; e.serveur.raidAt = T + h * HEURE; }), T);
  assert.equal(p(20).alertes.some((a) => a.id === 'raid'), false);
  assert.equal(p(10).alertes.find((a) => a.id === 'raid').niveau, 0);
  assert.notEqual(p(10).urgence?.id, 'raid', 'on continue à dire quoi faire');
  assert.equal(p(1.5).urgence.id, 'raid');
});

test('près de l’objectif, plus d’achat remboursé trop tard', () => {
  const p = faireLePlan(avec((x) => { x.argent.liquide = 19_900_000; }), T);
  const heuresAvantObjectif = p.rythme.manque / p.rythme.utilise;
  assert.ok(p.tropTard.length > 0);
  for (const x of p.achats) assert.ok(x.attente + x.remboursement <= heuresAvantObjectif, x.id);
});

test('un module par table au plus', () => {
  const e = avec((x) => { x.possede = { terrain1: 1, culture: 1, table: 1, ventilateur: 1 }; x.plants.P = 12; });
  assert.ok(!classerAchats(e, T).liste.some((x) => x.id === 'ventilateur'));
  e.possede.table = 2;
  assert.ok(classerAchats(e, T).liste.some((x) => x.id === 'ventilateur'));
});

test('une table de plus n’est proposée que si des plants attendent', () => {
  const e = avec((x) => { x.possede = { terrain1: 1, culture: 1, table: 1 }; x.plants.P = 6; });
  assert.ok(!classerAchats(e, T).liste.some((x) => x.id === 'table'));
  e.plants.P = 10;
  assert.ok(classerAchats(e, T).liste.some((x) => x.id === 'table'));
});

test('le rythme mesuré remplace l’estimation après 20 minutes', () => {
  let e = avec();
  e = reduire(e, { type: 'ville/entrer' }, T);
  e = reduire(e, { type: 'gain/ajouter', montant: 100_000, methode: 'magasins' }, T + 10 * MINUTE);
  assert.equal(faireLePlan(e, T + 10 * MINUTE).rythme.mesure, null);
  const p = faireLePlan(e, T + 30 * MINUTE);
  assert.equal(Math.round(p.rythme.mesure), 200_000);
  assert.equal(p.rythme.utilise, p.rythme.mesure);
});

test('horloge de ville : vendre, sortir, trop tard', () => {
  const a = (min) => faireLePlan(avec((e) => { e.ville.debut = T - min * MINUTE; }), T).alertes.find((x) => x.id === 'ville');
  assert.equal(a(29), undefined);
  assert.equal(a(30).titre, 'Va vendre maintenant');
  assert.equal(a(35).titre, 'Sors de la ville');
  assert.equal(a(41).titre, 'Temps de ville écoulé');
});

test('compte bancaire avant blanchiment, puis blanchir le surplus', () => {
  const e = avec((x) => { x.possede = { terrain1: 1 }; x.argent.liquide = 900_000; });
  let p = faireLePlan(e, T);
  assert.ok(p.alertes.some((a) => a.id === 'compte'));
  assert.ok(!p.alertes.some((a) => a.id === 'blanchir'));
  e.possede.compte = 1;
  p = faireLePlan(e, T);
  const b = p.alertes.find((a) => a.id === 'blanchir');
  assert.ok(b.action.somme >= 100_000 && b.action.somme <= 900_000);
  const f = reduire(e, { type: 'blanchir/lancer', somme: 100_000 }, T);
  assert.ok(!faireLePlan(f, T).alertes.some((a) => a.id === 'blanchir'), 'un blanchiment tourne déjà');
});

test('objectif atteint : la dette, puis partir', () => {
  const e = avec((x) => { x.argent.banque = 20_000_000; x.possede = { terrain1: 1, compte: 1 }; });
  let p = faireLePlan(e, T);
  assert.equal(p.objectifAtteint, true);
  assert.equal(p.urgence.id, 'dette');
  e.profil.dette = true;
  p = faireLePlan(e, T);
  assert.equal(p.urgence.id, 'objectif');
  assert.equal(p.ans.total, 50);
});

test('blanchiment avant le raid : date limite et maximum', () => {
  const e = avec((x) => { x.possede = { terrain1: 1, compte: 1 }; x.serveur.raidAt = T + 10 * HEURE; });
  const b = blanchimentAvantRaid(e, 1_000_000, T);
  assert.equal(b.possible, false);
  assert.ok(b.maximum > 500_000 && b.maximum < 700_000, `${b.maximum}`);
  assert.ok(b.limite < T);
});

test('compteuses : une seule en caravane, trois dans la petite maison', () => {
  assert.equal(bonusCompteuses({ compteuse1: 1, compteuse2: 1 }), 0.2);
  assert.ok(Math.abs(bonusCompteuses({ maison: 1, compteuse3: 3 }) - 0.9) < 1e-9);
  assert.equal(bonusCompteuses({}), 0);
});

test('revenu estimé : jamais négatif, augmente avec la Notoriété', () => {
  const h = hypotheses(etatInitial());
  let avant = 0;
  for (let n = 1; n <= 5; n++) {
    const r = revenuEstime({ possede: { camera1: 1, terrain1: 1, contrebande: 1, labo: 1 }, plants: {}, notoriete: n, h });
    for (const v of Object.values(r.postes)) assert.ok(v >= 0);
    assert.ok(r.total > avant);
    avant = r.total;
  }
});

test('plan valide dans tous les états extrêmes', () => {
  for (const raid of [null, T - 1, T, T + 1, T + HEURE, T + 7 * JOUR]) {
    for (const argent of [0, 1, 19_999_999, 1e10]) {
      const p = faireLePlan(avec((e) => { e.serveur.raidAt = raid; e.argent.liquide = argent; }), T);
      assert.ok(p.action.type);
      for (const v of [p.rythme.utilise, p.fortune.total, p.rythme.manque]) assert.ok(Number.isFinite(v));
      if (p.rythme.requis !== null) assert.ok(Number.isFinite(p.rythme.requis));
    }
  }
});
