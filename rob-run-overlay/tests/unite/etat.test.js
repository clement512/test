import test from 'node:test';
import assert from 'node:assert/strict';
import { etatInitial, reduire, assainir, reprendre, raccourciValide, valeurSac, NOMS_ACTIONS, annulable } from '../../src/moteur/etat.js';
import { fortune } from '../../src/moteur/plan.js';
import { HEURE, JOUR, MINUTE } from '../../src/donnees/regles.js';

const T = 1_800_000_000_000;
const suite = (e, ...actions) => actions.reduce((s, [a, t = T]) => reduire(s, a, t), e);

test('une action inconnue ou piégée ne change rien', () => {
  const e = etatInitial();
  for (const a of [null, undefined, {}, { type: 'x' }, { type: 'toString' }, { type: '__proto__' }, { type: 'constructor' }]) assert.equal(reduire(e, a, T), e);
});

test('aucune action ne modifie l’état reçu', () => {
  const gel = (o) => { if (o && typeof o === 'object') { Object.freeze(o); Object.values(o).forEach(gel); } return o; };
  const e = gel(assainir({
    pret: true, argent: { liquide: 900_000, banque: 1_500_000 }, possede: { terrain1: 1, compte: 1, culture: 1, table: 1, collections1: 1 },
    minuteurs: [{ id: 3, type: 'recolte', nom: 'R', debut: T, fin: T + 1 }], sac: [{ id: 'yacht_key_1', n: 1 }],
    session: { debut: T - HEURE, gains: [{ id: 2, montant: 5, methode: 'autre', quand: T }] }, ville: { debut: T - 1 },
  }));
  for (const type of NOMS_ACTIONS) {
    for (const reste of [{}, { id: 3, relancer: true, genre: 'perso', duree: 1000, valeurs: { liquide: 1 }, somme: 100, montant: 4, methode: 'autre' }, { id: 'table', payer: true, collection: 'b1', piece: 0, n: 1, cible: 'banque', boucle: 'collines', rarete: 'P', index: 1, delta: 5 }]) {
      assert.doesNotThrow(() => reduire(e, { type, ...reste }, T), type);
    }
  }
});

test('gain : va dans le liquide, ouvre une session, se retire', () => {
  let e = suite(etatInitial(), [{ type: 'gain/ajouter', montant: 12_000, methode: 'magasins' }]);
  assert.equal(e.argent.liquide, 12_000);
  assert.equal(e.session.debut, T);
  const [g] = e.session.gains;
  e = reduire(e, { type: 'gain/retirer', id: g.id }, T);
  assert.equal(e.argent.liquide, 0);
  assert.equal(e.session.gains.length, 0);
  for (const montant of [0, -5, NaN, '12', Infinity]) assert.equal(reduire(e, { type: 'gain/ajouter', montant, methode: 'magasins' }, T), e, String(montant));
  assert.equal(reduire(e, { type: 'gain/ajouter', montant: 5, methode: 'inconnue' }, T), e);
});

test('acheter ne change pas la fortune, corriger la base non plus l’argent', () => {
  const e = suite(etatInitial(), [{ type: 'argent/maj', valeurs: { liquide: 100_000, banque: 80_000 } }]);
  const avant = fortune(e).total;
  const a = reduire(e, { type: 'achat/ajouter', id: 'terrain1', payer: true }, T);
  assert.equal(fortune(a).total, avant);
  assert.deepEqual([a.argent.liquide, a.argent.banque], [0, 30_000]);
  const b = reduire(e, { type: 'achat/ajouter', id: 'terrain1' }, T);
  assert.equal(b.argent.liquide, 100_000);
  assert.equal(reduire(b, { type: 'achat/ajouter', id: 'terrain1' }, T), b, 'maximum atteint');
  assert.deepEqual(reduire(b, { type: 'achat/retirer', id: 'terrain1' }, T).possede, {});
});

test('la recherche ne se paie qu’une fois', () => {
  let e = suite(etatInitial(), [{ type: 'argent/maj', valeurs: { liquide: 1_000_000 } }]);
  e = suite(e, [{ type: 'achat/ajouter', id: 'table', payer: true }], [{ type: 'achat/ajouter', id: 'table', payer: true }]);
  assert.equal(e.argent.liquide, 1_000_000 - 30_000 - 40_000 - 40_000);
});

test('blanchiment : l’argent passe en banque seulement une fois encaissé', () => {
  let e = suite(etatInitial(), [{ type: 'argent/maj', valeurs: { liquide: 500_000 } }], [{ type: 'blanchir/lancer', somme: 9e9 }]);
  const [m] = e.minuteurs;
  assert.equal(m.somme, 500_000);
  assert.ok(Math.abs((m.fin - m.debut) / MINUTE - 520) < 6);
  assert.deepEqual([e.argent.liquide, e.argent.banque], [500_000, 0]);
  e = reduire(e, { type: 'minuteur/valider', id: m.id }, T);
  assert.deepEqual([e.argent.liquide, e.argent.banque, e.minuteurs.length], [0, 500_000, 0]);
  const c = reduire(e, { type: 'blanchir/calibrer', somme: 1_000_000, duree: 6 * HEURE }, T);
  assert.ok(Math.abs(c.blanchiment.correction - 360 / 964) < 0.001);
  assert.equal(reduire(c, { type: 'blanchir/calibrer' }, T).blanchiment.correction, 1);
});

test('blanchiment : on ne pose pas deux fois le même argent', () => {
  let e = suite(etatInitial(), [{ type: 'argent/maj', valeurs: { liquide: 500_000 } }], [{ type: 'blanchir/lancer', somme: 300_000 }], [{ type: 'blanchir/lancer', somme: 300_000 }]);
  assert.deepEqual(e.minuteurs.map((m) => m.somme), [300_000, 200_000]);
  assert.equal(reduire(e, { type: 'blanchir/lancer', somme: 1 }, T), e);
});

test('minuteurs : relancer garde la durée, ajuster réarme la sonnerie', () => {
  let e = suite(etatInitial(), [{ type: 'minuteur/lancer', genre: 'recolte', duree: HEURE }]);
  const id = e.minuteurs[0].id;
  e = reduire(e, { type: 'minuteur/sonne', id }, T + HEURE);
  assert.equal(e.minuteurs[0].sonne, true);
  const r = reduire(e, { type: 'minuteur/valider', id, relancer: true }, T + 2 * HEURE);
  assert.deepEqual([r.minuteurs[0].debut, r.minuteurs[0].fin, r.minuteurs[0].sonne], [T + 2 * HEURE, T + 3 * HEURE, false]);
  const j = reduire(e, { type: 'minuteur/ajuster', id, delta: 5 * MINUTE }, T + HEURE);
  assert.equal(j.minuteurs[0].sonne, false);
  assert.equal(reduire(e, { type: 'minuteur/lancer', genre: 'cible', duree: 5000 }, T), e);
  assert.equal(reduire(e, { type: 'minuteur/lancer', genre: 'perso', duree: 0 }, T), e);
});

test('circuit : braquage fini lance la réapparition et passe au suivant', () => {
  let e = etatInitial();
  const n = e.circuit.etapes.length;
  for (let i = 0; i < n; i++) e = reduire(e, { type: 'circuit/fini' }, T + i);
  assert.equal(e.circuit.index, 0);
  assert.equal(e.minuteurs.filter((m) => m.type === 'cible').length, n);
  e = reduire(e, { type: 'circuit/fini' }, T + 9 * MINUTE);
  assert.equal(e.minuteurs.length, n, 'un seul minuteur par bâtiment');
  const b = reduire(e, { type: 'circuit/fini', cible: 'banque' }, T);
  assert.equal(b.minuteurs.at(-1).fin - T, 4 * MINUTE);
  assert.equal(b.circuit.index, e.circuit.index);
});

test('circuit : ajouter et retirer garde un index valide', () => {
  let e = reduire(etatInitial(), { type: 'circuit/aller', index: 3 }, T);
  const [a] = e.circuit.etapes;
  const vise = e.circuit.etapes[3];
  e = reduire(e, { type: 'circuit/basculer', cible: a }, T);
  assert.equal(e.circuit.etapes[e.circuit.index], vise);
  assert.equal(e.circuit.boucle, null);
  for (const id of [...e.circuit.etapes]) e = reduire(e, { type: 'circuit/basculer', cible: id }, T);
  assert.equal(e.circuit.etapes.length, 1);
  assert.equal(e.circuit.index, 0);
});

test('sac : total par acheteur, vente partielle', () => {
  let e = suite(etatInitial(), [{ type: 'sac/ajouter', id: 'yacht_key_1' }], [{ type: 'sac/ajouter', id: 'collection_reward_cargo_24', n: 2 }], [{ type: 'sac/ajouter', id: 'inconnu' }]);
  assert.deepEqual(valeurSac(e), { total: 3_000_000 + 1_250_000, cases: 6, quantite: 3 });
  assert.equal(valeurSac(e, 'r').total, 3_000_000);
  e = reduire(e, { type: 'sac/vendre', acheteur: 'r' }, T);
  assert.equal(e.argent.liquide, 3_000_000);
  assert.equal(e.sac.length, 1);
  e = reduire(e, { type: 'sac/vendre', acheteur: 'c' }, T);
  assert.equal(e.argent.liquide, 4_250_000);
  assert.deepEqual(e.session.gains.map((g) => g.methode), ['magasins', 'cargaisons']);
  e = suite(e, [{ type: 'sac/ajouter', id: 'yacht_key_1', n: 2 }], [{ type: 'sac/ajouter', id: 'yacht_key_1', n: -5 }]);
  assert.equal(e.sac.length, 0);
});

test('centre de vente : bonus du district sur le butin, jamais sur les cargaisons', () => {
  let e = suite(etatInitial(), [{ type: 'sac/ajouter', id: 'yacht_key_1' }], [{ type: 'sac/ajouter', id: 'collection_reward_cargo_24' }]);
  assert.equal(valeurSac(e, 'r', true).total, 3_000_000, 'sans parcelle, pas de bonus');
  e = suite(e, [{ type: 'achat/ajouter', id: 'terrain1' }], [{ type: 'achat/ajouter', id: 'terrain2' }]);
  assert.equal(valeurSac(e, 'r', true).total, 3_600_000);
  assert.equal(valeurSac(e, 'c', true).total, valeurSac(e, 'c').total);
  const vendu = reduire(e, { type: 'sac/vendre', acheteur: 'r', centre: true }, T);
  assert.equal(vendu.argent.liquide, 3_600_000);
  assert.deepEqual(vendu.sac.map((x) => x.id), ['collection_reward_cargo_24']);
  assert.equal(reduire(e, { type: 'sac/vendre' }, T), e);
});

test('collections : une série complète devient une caisse', () => {
  let e = suite(etatInitial(), [{ type: 'collection/maj', collection: 'b1', piece: 3, n: 99 }]);
  assert.deepEqual(e.collections.b1, [0, 0, 0, 10]);
  e = reduire(e, { type: 'collection/caisse', collection: 'b1' }, T);
  assert.deepEqual(e.collections, {});
  assert.equal(e.sac[0].id, 'collection_reward_cargo_0');
  assert.deepEqual(suite(etatInitial(), [{ type: 'collection/maj', collection: 'b1', piece: 0, n: 1 }], [{ type: 'collection/maj', collection: 'b1', piece: 0, n: 0 }]).collections, {});
});

test('nouveau serveur : garde les années, les réglages et l’historique, remet le reste à zéro', () => {
  let e = suite(etatInitial(),
    [{ type: 'reglages/maj', valeurs: { coin: 'bas-gauche' } }],
    [{ type: 'profil/maj', valeurs: { anneesTotales: 80 } }],
    [{ type: 'ville/entrer' }],
    [{ type: 'gain/ajouter', montant: 21_000_000, methode: 'gros' }],
    [{ type: 'dette/payer' }]);
  e = reduire(e, { type: 'serveur/nouveau', neuf: true }, T + HEURE);
  assert.equal(e.profil.anneesTotales, 80 + 50);
  assert.equal(e.profil.dette, false);
  assert.equal(e.serveur.raidAt, T + HEURE + 7 * JOUR);
  assert.equal(e.argent.liquide, 0);
  assert.equal(e.reglages.coin, 'bas-gauche');
  assert.equal(e.sessions[0].total, 21_000_000);
  assert.equal(e.serveurs[0].ans, 50);
  assert.equal(e.pret, true);
  assert.equal(reduire(e, { type: 'serveur/nouveau', compter: false }, T).profil.anneesTotales, 130);
});

test('mode de jeu : la Notoriété suit, sauf correction du joueur', () => {
  let e = reduire(etatInitial(), { type: 'profil/maj', valeurs: { mode: 'duo' } }, T);
  assert.equal(e.profil.notoriete, 2);
  e = reduire(e, { type: 'profil/maj', valeurs: { notoriete: 4 } }, T);
  assert.equal(e.profil.notoriete, 4);
  assert.equal(reduire(e, { type: 'profil/maj', valeurs: { mode: 'constructor', notoriete: 99 } }, T).profil.notoriete, 5);
});

test('raccourcis acceptés et refusés', () => {
  for (const r of ['F6', 'F12', 'Control+Shift+K', 'Alt+1', 'num5', 'Insert']) assert.ok(raccourciValide(r), r);
  for (const r of ['', 'K', 'Shift+K', 'F99', 'Control+Control+K', 'Ctrl+K', 'Escape', 'Control+', null, 5, 'Control+Tab']) assert.ok(!raccourciValide(r), String(r));
});

test('assainir : résiste à n’importe quoi', () => {
  const propre = JSON.stringify(etatInitial());
  for (const x of [null, undefined, 5, 'x', [], { argent: 'x', possede: [], minuteurs: {}, sac: null, circuit: 3, session: [], reglages: 7, collections: [1] }]) assert.equal(JSON.stringify(assainir(x)), propre);
  const e = assainir({
    argent: { liquide: -5, banque: 1e99, autres: NaN },
    possede: { table: 99, inconnu: 3, terrain1: 1 },
    minuteurs: [{ id: 1, type: 'recolte', debut: T, fin: T - 1 }, { id: 2, type: 'cible', cible: 'nulle-part', debut: T, fin: T + 1 }, { id: 7, type: 'perso', nom: '<img src=x>\n'.repeat(20), debut: T, fin: T + 1 }],
    circuit: { etapes: ['banque', 'banque', 'x'], index: 50 },
    reglages: { raccourcis: { panneau: 'Escape', ville: 'F2', butin: null }, taille: 50, opacite: 0, coin: 'milieu', hypotheses: { presence: 4, autre: 1 } },
  });
  assert.deepEqual(e.argent, { liquide: 0, banque: 1e10, autres: 0 });
  assert.deepEqual(e.possede, { table: 6, terrain1: 1 });
  assert.equal(e.minuteurs.length, 1);
  assert.ok(e.minuteurs[0].nom.length <= 40);
  assert.equal(e.compteur, 8);
  assert.deepEqual(e.circuit, { boucle: null, etapes: ['banque'], index: 0 });
  assert.deepEqual(e.reglages.raccourcis, { affichage: 'F6', braquage: 'F7', panneau: 'F8', ville: 'F2', butin: null });
  assert.deepEqual([e.reglages.taille, e.reglages.opacite, e.reglages.coin], [1.6, 0.4, 'haut-droite']);
  assert.deepEqual(e.reglages.hypotheses, { presence: 1 });
});

test('assainir ne perd rien d’un état valide', () => {
  let e = suite(etatInitial(),
    [{ type: 'demarrage/fini' }], [{ type: 'serveur/age', jours: 2, heures: 3 }], [{ type: 'ville/entrer' }],
    [{ type: 'gain/ajouter', montant: 777_000, methode: 'gros' }], [{ type: 'achat/ajouter', id: 'terrain1', payer: true }],
    [{ type: 'plants/maj', rarete: 'E', n: 4 }], [{ type: 'minuteur/lancer', genre: 'perso', nom: 'Test', duree: 5000 }],
    [{ type: 'blanchir/lancer', somme: 1000 }], [{ type: 'circuit/fini' }], [{ type: 'sac/ajouter', id: 'yacht_key_1' }],
    [{ type: 'collection/maj', collection: 'u8', piece: 1, n: 1 }], [{ type: 'reglages/maj', valeurs: { taille: 1.25, hypotheses: { coffresParHeure: 9 } } }]);
  e = { ...e, vuA: T };
  assert.deepEqual(assainir(JSON.parse(JSON.stringify(e))), e);
});

test('reprise : la session s’arrête au dernier moment connu', () => {
  let e = suite(etatInitial(), [{ type: 'ville/entrer' }], [{ type: 'gain/ajouter', montant: 5, methode: 'autre' }], [{ type: 'circuit/fini' }]);
  e = { ...e, vuA: T + HEURE };
  const court = reprendre(e, T + HEURE + 5 * MINUTE);
  assert.equal(court.session.fin, null);
  const long = reprendre(e, T + 9 * HEURE);
  assert.equal(long.session.fin, T + HEURE);
  assert.equal(long.ville.debut, null);
  assert.equal(long.minuteurs.length, 0);
});

test('annuler concerne les saisies, pas l’affichage', () => {
  assert.ok(annulable('gain/ajouter'));
  assert.ok(!annulable('reglages/maj'));
  assert.ok(!annulable('minuteur/sonne'));
});
