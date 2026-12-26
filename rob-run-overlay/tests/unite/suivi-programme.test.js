import test from 'node:test';
import assert from 'node:assert/strict';
import { creerSuivi } from '../../src/principal/suivi.js';
import { etatInitial, reduire } from '../../src/moteur/etat.js';
import { lireEcran } from '../../src/moteur/lecture.js';
import { ouvrir } from '../ecrans/ouvrir.js';

function programme() {
  let etat = { ...etatInitial(), pret: true };
  let t = 1_800_000_000_000;
  const suivi = creerSuivi({ lireEtat: () => etat, agir: (a) => { etat = reduire(etat, a, t); }, maintenant: () => t });
  return {
    suivi,
    get etat() { return etat; },
    agir(a) { suivi.surActionDuJoueur(a); etat = reduire(etat, a, t); },
    attendre(ms) { t += ms; },
    /** Montre deux fois de suite une maquette d'écran, comme le ferait la capture. */
    montrer(nom) { const lu = lireEcran(ouvrir(nom)); let vite; for (let i = 0; i < 2; i++) { t += 700; vite = suivi.surLecture(lu, t); } return vite; },
    ligne(texte, passe = false) { t += 1000; suivi.surMessages([{ heure: t, texte: `[Info] ${texte}` }], passe); },
    textes: () => suivi.infos().histoire.map((h) => h.texte.replaceAll('\u00A0', ' ')),
  };
}

test('des maquettes d’écran aux comptes : ville, sac, vente, puis bureau', () => {
  const p = programme();
  assert.equal(p.suivi.surLecture(lireEcran(ouvrir('ville')), 1), true, 'premier indice : on revérifie vite');
  p.montrer('ville');
  p.montrer('sac-ville');
  p.montrer('vente');
  p.montrer('vente-apres');
  assert.deepEqual(p.etat.session.gains.map((g) => [g.methode, g.montant]), [['ventes', 49_500]]);
  assert.equal(p.etat.argent.liquide, 2_344 + 49_500);
  p.montrer('desert');
  p.montrer('bureau');
  assert.deepEqual([p.etat.argent.liquide, p.etat.argent.banque], [923_527 + 860, 19_001]);
  assert.deepEqual(p.textes(), ['Entrée en ville', '2,3 k$ de plus sur toi', 'Vente comptée : 50 k$', 'Sortie de la ville', 'Bureau lu : 924 k$ dessus, 19 k$ en banque']);
  assert.equal(p.suivi.infos().note.texte, p.suivi.infos().histoire.at(-1).texte);
});

test('l’historique reste court et ne répète pas les séries', () => {
  const p = programme();
  p.montrer('ville');
  for (let i = 0; i < 6; i++) p.ligne('Use target: cargo_charge_workbench_garden_bed via CompositeTargetProvider');
  assert.deepEqual(p.textes(), ['Entrée en ville', 'Minuteur lancé : Récolte']);
  for (let i = 0; i < 40; i++) p.montrer(i % 2 ? 'ville' : 'desert');
  assert.ok(p.suivi.infos().histoire.length <= 20);
});

test('machine inconnue : une question, puis on retient la réponse', () => {
  const p = programme();
  const utiliser = () => p.ligne('Use target: bench_of_doom via CompositeTargetProvider');
  utiliser();
  p.agir({ type: 'minuteur/lancer', genre: 'contrebande', duree: 60_000 });
  assert.deepEqual(p.suivi.infos().proposition, { nom: 'bench_of_doom', minuteur: 'Contrebande' });
  p.suivi.repondre(true);
  assert.equal(p.suivi.infos().proposition, null);
  assert.deepEqual(p.etat.reglages.suivi.machines, { bench_of_doom: 'contrebande' });
  p.agir({ type: 'minuteur/retirer', id: p.etat.minuteurs[0].id });
  p.attendre(10_000);
  utiliser();
  assert.equal(p.etat.minuteurs.at(-1).type, 'contrebande');

  p.ligne('Use target: lamp_42 via CompositeTargetProvider');
  p.agir({ type: 'minuteur/lancer', genre: 'cargaison', duree: 60_000 });
  p.suivi.repondre(false);
  assert.equal(p.etat.reglages.suivi.machines.lamp_42, 'rien');
  assert.equal(p.etat.reglages.suivi.machines.bench_of_doom, 'contrebande');
  p.attendre(10_000);
  p.ligne('Use target: lamp_42 via CompositeTargetProvider');
  p.agir({ type: 'minuteur/lancer', genre: 'cargaison', duree: 60_000 });
  assert.equal(p.suivi.infos().proposition, null, 'on ne repose pas la question');
});

test('journal d’une partie finie : on n’en tire rien', () => {
  const p = programme();
  const maintenant = 1_800_000_000_000;
  const vieux = (min, texte) => ({ heure: maintenant - min * 60_000, texte: `[Info] ${texte}` });
  p.suivi.surMessages([vieux(60, 'Role changed: Settler -> Robber'), vieux(20, 'Game.Quit')], true);
  p.suivi.battre(true);
  assert.equal(p.etat.ville.debut, null, 'le journal est muet depuis 20 min');

  p.suivi.surMessages([vieux(50, 'Role changed: Settler -> Robber'), vieux(1, 'Item switched: a -> b')], true);
  p.suivi.battre(true);
  assert.equal(p.etat.ville.debut, null, 'une visite ne dure pas 50 min');
  p.montrer('ville');
  assert.equal(p.etat.ville.debut, maintenant + 700, 'la mini-carte tranche, à partir de maintenant');
});

test('journal d’une partie en cours : on retrouve l’heure d’arrivée en ville', () => {
  const p = programme();
  const maintenant = 1_800_000_000_000;
  const vieux = (min, texte) => ({ heure: maintenant - min * 60_000, texte: `[Info] ${texte}` });
  p.suivi.surMessages([vieux(90, 'Role changed: Citizen -> Settler'), vieux(12, 'Role changed: Settler -> Robber'), vieux(1, 'Item switched: a -> b')], true);
  assert.equal(p.etat.ville.debut, null);
  p.suivi.battre(true);
  assert.equal(p.etat.ville.debut, maintenant - 12 * 60_000);
});
