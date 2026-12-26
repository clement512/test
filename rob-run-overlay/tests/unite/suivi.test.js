import test from 'node:test';
import assert from 'node:assert/strict';
import { comprendre } from '../../src/moteur/journal.js';
import { creerMemoire, machineAApprendre, raconter, surEcran, surJournal, surTemps } from '../../src/moteur/suivi.js';
import { assainir, dejaCompte, etatInitial, reduire, reprendre } from '../../src/moteur/etat.js';
import { dureeBlanchiment } from '../../src/moteur/calculs.js';
import { HEURE, MINUTE } from '../../src/donnees/regles.js';

const T = new Date(2026, 11, 26, 20, 0).getTime();

/** Une partie simulée : on montre des écrans et des lignes de journal, et on regarde ce que Perpète en fait. */
function partie(argent = {}, suivi = {}) {
  const m = creerMemoire();
  const dits = [];
  let t = T;
  let etat = { ...etatInitial(), pret: true, argent: { liquide: 0, banque: 0, autres: 0, ...argent } };
  const agir = (a) => {
    const avant = etat;
    etat = reduire(etat, a, t);
    const dit = etat === avant ? null : raconter(avant, etat, a);
    if (dit) dits.push(dit.texte.replaceAll('\u00A0', ' '));
  };
  agir({ type: 'reglages/maj', valeurs: { suivi: { ecran: true, journal: true, ...suivi } } });
  dits.length = 0;
  let zone = null;
  return {
    m,
    dits,
    agir,
    get t() { return t; },
    get etat() { return etat; },
    get gains() { return etat.session.gains.map((g) => [g.methode, g.montant]); },
    /** Montre le même écran plusieurs fois de suite. */
    voir(lu = {}, fois = 2) {
      if (lu.zone !== undefined) ({ zone } = lu);
      for (let i = 0; i < fois; i++) {
        t += 700;
        surEcran(m, { fenetre: null, sac: null, ...lu, zone }, t, etat).forEach(agir);
      }
    },
    sac(total, billets, fois) { this.voir({ fenetre: 'sac', sac: total, billets }, fois); },
    vente(cout, bonus, sac, billets, fois) { this.voir({ fenetre: 'vente', cout, bonus, total: cout + bonus, sac, billets }, fois); },
    bureau(lu, fois) { this.voir({ fenetre: 'bureau', onglet: lu.propre === undefined ? 'stock' : 'blanchiment', propre: null, actif: null, ...lu }, fois); },
    journal(...lignes) { for (const l of lignes) { t += 1000; surJournal(m, comprendre(`[Info] ${l}`), t, etat).forEach(agir); } },
    attendre(ms, ouvert = true) { t += ms; surTemps(m, t, etat, ouvert).forEach(agir); },
  };
}

test('une sortie complète : chaque dollar est compté une fois', () => {
  const p = partie();
  p.voir({ zone: 'desert' });
  p.sac(1_000, 0);
  p.voir({ zone: 'ville' }, 1);
  const arrivee = p.t;
  p.voir();
  assert.equal(p.etat.ville.debut, arrivee, 'le compte à rebours part de la première image en ville');

  p.sac(3_344, 344);
  p.sac(3_844, 844);
  assert.deepEqual(p.gains, [['billets', 844]], 'les petites sommes font une seule ligne');

  p.vente(45_000, 4_500, 3_844, 844);
  p.vente(0, 0, 3_844, 844);
  assert.deepEqual(p.gains.at(-1), ['ventes', 49_500], 'la vente est comptée dès sa conclusion');
  p.voir();
  p.sac(53_344, 50_344);
  assert.equal(p.gains.length, 2, 'ses billets ne sont pas comptés une deuxième fois');
  assert.equal(p.etat.argent.liquide, 50_344);

  p.voir({ zone: 'desert' });
  assert.equal(p.etat.ville.debut, null);
  p.bureau({ sale: 0, banque: 0, sac: 53_344, billets: 50_344 });
  p.bureau({ sale: 50_344, banque: 0, sac: 3_000, billets: 0 });
  assert.equal(p.etat.argent.liquide, 50_344, 'poser l’argent ne change pas le total');
  assert.equal(p.gains.reduce((s, [, n]) => s + n, 0), 50_344);
  assert.deepEqual(p.dits, [
    'Entrée en ville', 'Billets ramassés : 344 $', 'Billets ramassés : 844 $', 'Vente comptée : 50 k$', 'Sortie de la ville',
    'Bureau lu : 0 $ dessus, 0 $ en banque', 'Bureau lu : 50 k$ dessus, 0 $ en banque',
  ]);
  const [m] = p.etat.minuteurs;
  assert.deepEqual([m.type, m.somme, Math.round(m.fin - m.debut)], ['blanchiment', 50_344, Math.round(dureeBlanchiment(50_344))]);
});

test('objets repris à l’acheteur : rien n’est compté', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.sac(50_000, 0);
  p.vente(45_000, 0, 5_000, 0);
  p.vente(0, 0, 50_000, 0);
  p.sac(50_000, 0);
  assert.deepEqual(p.gains, []);
});

test('fenêtre fermée avant la fin : les billets disent que la vente a eu lieu', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.sac(45_000, 0);
  p.vente(45_000, 0, 0, 0);
  p.voir();
  p.sac(45_000, 45_000);
  assert.deepEqual(p.gains, [['ventes', 45_000]]);
});

test('vente dans la base : comptée aussi, mais pas l’argent repris sur le bureau', () => {
  const p = partie();
  p.voir({ zone: 'desert' });
  p.bureau({ sale: 100_000, banque: 0, sac: 35_000, billets: 0 });
  p.bureau({ sale: 90_000, banque: 0, sac: 45_000, billets: 10_000 });
  p.voir();
  p.sac(45_000, 10_000);
  assert.deepEqual(p.gains, []);
  p.vente(35_000, 0, 10_000, 10_000);
  p.vente(0, 0, 10_000, 10_000);
  p.voir();
  p.sac(45_000, 45_000);
  assert.deepEqual(p.gains, [['ventes', 35_000]]);
  assert.equal(p.etat.argent.liquide, 135_000);
});

test('une bulle d’aide qui cache des billets ne fait ni perte ni gain', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.sac(12_000, 2_000);
  p.sac(12_000, 0, 5);
  assert.equal(p.etat.argent.liquide, 2_000);
  p.voir();
  p.sac(12_000, 0);
  assert.equal(p.etat.argent.liquide, 2_000, 'le total du sac n’a pas baissé : on attend de revoir');
  p.voir();
  p.sac(12_000, 0);
  assert.equal(p.etat.argent.liquide, 0, 'revu à une autre ouverture du sac : c’est vrai');
  p.sac(12_500, 2_000);
  assert.equal(p.etat.argent.liquide, 2_000);
  assert.deepEqual(p.gains, [], 'retrouver la même somme n’est pas un gain');
});

test('tout perdre en ville', () => {
  const p = partie({ liquide: 500_000 });
  p.voir({ zone: 'desert' });
  p.bureau({ sale: 500_000, banque: 30_000, propre: 0, actif: true, sac: 0, billets: 0 });
  p.voir({ zone: 'ville' });
  p.sac(80_000, 20_000);
  p.vente(60_000, 0, 20_000, 20_000);
  p.vente(0, 0, 20_000, 20_000);
  assert.equal(p.etat.argent.liquide, 580_000);
  p.voir({ zone: 'desert' });
  p.sac(0, 0);
  assert.equal(p.etat.argent.liquide, 500_000, 'il ne reste que ce qui est sur le bureau');
  assert.match(p.dits.at(-1), /^80 k\$ de moins/);
});

test('un achat fait avant de rouvrir le sac n’efface pas la vente', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.sac(1_000, 1_000);
  p.vente(60_000, 0, 1_000, 1_000);
  p.vente(0, 0, 1_000, 1_000);
  p.voir({ zone: 'desert' });
  p.sac(11_000, 11_000);
  assert.deepEqual(p.gains, [['ventes', 60_000]]);
  assert.equal(p.etat.argent.liquide, 11_000);
});

test('le joueur note aussi ses ventes : une seule fois, dans un ordre ou dans l’autre', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.sac(45_000, 0);
  p.vente(45_000, 0, 0, 0);
  p.vente(0, 0, 0, 0);
  assert.equal(dejaCompte(p.etat, 46_000, p.t)?.montant, 45_000);
  p.agir({ type: 'gain/ajouter', montant: 46_000, methode: 'gros' });
  assert.deepEqual(p.gains, [['gros', 45_000]], 'son classement, mon montant');
  assert.equal(dejaCompte(p.etat, 46_000, p.t), null, 'une deuxième fois, c’est une autre vente');

  p.sac(45_000, 45_000);
  p.vente(30_000, 0, 45_000, 45_000);
  p.agir({ type: 'gain/ajouter', montant: 29_000, methode: 'police' });
  p.vente(0, 0, 45_000, 45_000);
  p.voir();
  p.sac(75_000, 75_000);
  assert.deepEqual(p.gains, [['gros', 45_000], ['police', 30_000]]);
  assert.equal(p.etat.argent.liquide, 75_000);
});

test('bureau : l’argent propre est déduit, puis lu, et la vraie vitesse apprise', () => {
  const p = partie();
  p.voir({ zone: 'desert' });
  p.bureau({ sale: 100_000, propre: 0, banque: 5_000, actif: true, sac: 0, billets: 0 });
  p.voir();
  p.attendre(20 * MINUTE);
  p.bureau({ sale: 82_000, banque: 5_000, sac: 0, billets: 0 });
  assert.deepEqual([p.etat.suivi.bureau.propre, p.etat.argent.liquide], [18_000, 100_000]);
  p.bureau({ sale: 81_550, propre: 18_450, banque: 5_000, actif: true, sac: 0, billets: 0 });
  assert.equal(p.etat.blanchiment.correction, 1, 'on ne mesure qu’entre deux lectures sûres et espacées');
  p.voir();
  p.attendre(30 * MINUTE);
  p.bureau({ sale: 54_550, propre: 45_450, banque: 5_000, actif: true, sac: 0, billets: 0 });
  const attendu = 30 * MINUTE / (dureeBlanchiment(81_550) - dureeBlanchiment(54_550));
  assert.ok(Math.abs(p.etat.blanchiment.correction / attendu - 1) < 0.01);

  p.bureau({ sale: 54_550, propre: 0, banque: 50_450, actif: true, sac: 0, billets: 0 });
  assert.deepEqual(p.etat.argent, { liquide: 54_550, banque: 50_450, autres: 0 });
  assert.deepEqual(p.gains, [], 'blanchir n’est pas gagner');
  assert.equal(p.etat.minuteurs.length, 1);
  p.bureau({ sale: 54_550, propre: 0, banque: 50_450, actif: false, sac: 0, billets: 0 });
  assert.equal(p.etat.minuteurs.length, 0, 'à l’arrêt, pas de minuteur');
  p.bureau({ sale: 54_550, banque: 50_450, sac: 0, billets: 0 });
  assert.equal(p.etat.minuteurs.length, 0, 'l’autre onglet ne dit pas s’il tourne : on s’en souvient');
});

test('retour de la ville directement au bureau : ce qu’on a ramassé en chemin est un gain', () => {
  const p = partie();
  p.voir({ zone: 'desert' });
  p.bureau({ sale: 10_000, propre: 5_000, banque: 0, actif: true, sac: 0, billets: 0 });
  p.voir({ zone: 'ville' });
  p.sac(4_000, 4_000);
  p.voir({ zone: 'desert' });
  p.bureau({ sale: 29_000, propre: 15_000, banque: 0, actif: true, sac: 0, billets: 0 });
  assert.deepEqual(p.gains, [['billets', 29_000]]);
  assert.equal(p.etat.argent.liquide, 44_000);
});

test('retrait au distributeur : l’argent change de poche', () => {
  const p = partie({ banque: 60_000 });
  p.voir({ zone: 'ville' });
  p.sac(0, 0);
  p.journal('Use target: atm via CompositeTargetProvider');
  p.sac(20_000, 20_000);
  assert.deepEqual([p.etat.argent.liquide, p.etat.argent.banque, p.gains.length], [20_000, 40_000, 0]);
  assert.equal(p.dits.at(-1), 'Retrait : 20 k$');
});

test('un détour par la carte du monde garde la même visite, un vrai retour en ouvre une autre', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  const { debut } = p.etat.ville;
  p.attendre(12 * MINUTE);
  p.voir({ zone: 'desert' });
  assert.equal(p.etat.ville.debut, null);
  p.attendre(MINUTE);
  p.voir({ zone: 'ville' });
  assert.equal(p.etat.ville.debut, debut);
  p.voir({ zone: 'desert' });
  p.attendre(5 * MINUTE);
  p.voir({ zone: 'ville' });
  assert.ok(p.etat.ville.debut > debut + 15 * MINUTE);
});

test('le joueur a toujours raison : le suivi n’agit que lorsque le lieu change', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.agir({ type: 'ville/sortir' });
  p.voir({}, 20);
  assert.equal(p.etat.ville.debut, null);
  p.voir({ zone: 'desert' });
  p.agir({ type: 'ville/entrer' });
  const { debut } = p.etat.ville;
  p.voir({ zone: 'ville' });
  assert.equal(p.etat.ville.debut, debut);
  p.voir({ zone: 'desert' }, 1);
  p.voir({ zone: 'ville' });
  assert.equal(p.etat.ville.debut, debut, 'une seule image ne suffit pas');
});

test('journal seul : ville, machines et circuit', () => {
  const p = partie();
  const fouille = (nom) => `Use target: ${nom} via LootNodeTargetProvider`;
  p.journal('NetworkStep - Changed on "InRealmNotInBattle".', 'NetworkStep - Changed on "InBattle".');
  const arrivee = p.t;
  p.attendre(MINUTE);
  p.journal('Use target: sample_security_panel via SecurityPanelTargetProvider', fouille('container_type_cashbox'));
  assert.equal(p.etat.ville.debut, arrivee, 'l’heure d’arrivée vient du journal');

  const premier = p.etat.circuit.etapes[0];
  p.journal(fouille('office_cabinet'), fouille('office_cabinet'), fouille('safe'), 'Change state: Idle -> InVehicle');
  assert.equal(p.etat.circuit.index, 1);
  assert.equal(p.etat.minuteurs[0].cible, premier);
  p.journal('Change state: InVehicle -> Idle', fouille('safe'), 'Change state: Idle -> InVehicle');
  assert.equal(p.etat.circuit.index, 1, 'un seul meuble fouillé n’est pas un braquage');

  p.journal('Use target: cargo_charge_workbench_garden_bed via CompositeTargetProvider');
  assert.equal(p.etat.ville.debut, null, 'une table de culture : on est à la base');
  const recolte = () => p.etat.minuteurs.filter((m) => m.type === 'recolte');
  p.attendre(MINUTE);
  p.journal('Use target: cargo_charge_workbench_garden_bed via CompositeTargetProvider');
  assert.deepEqual(recolte().map((m) => m.debut), [p.t], 'la deuxième table repousse l’heure');
  p.attendre(20 * MINUTE);
  p.journal('Use target: cargo_charge_workbench_garden_bed via CompositeTargetProvider');
  assert.ok(recolte()[0].debut < p.t, 'regarder une table qui pousse ne relance rien');
  p.attendre(HEURE);
  p.journal('Use target: cargo_charge_workbench_garden_bed via CompositeTargetProvider');
  assert.deepEqual(recolte().map((m) => m.debut), [p.t], 'une fois prête, la récolte relance');
  assert.equal(p.dits.at(-1), 'Minuteur lancé : Récolte');
});

test('journal : circuit automatique coupé, et mots inconnus appris du joueur', () => {
  const p = partie({}, { circuit: false });
  p.voir({ zone: 'ville' });
  const { index } = p.etat.circuit;
  p.journal(...['a', 'b', 'c', 'd', 'e'].map((x) => `Use target: ${x}_1 via LootNodeTargetProvider`), 'Change state: Idle -> InVehicle');
  assert.equal(p.etat.circuit.index, index);

  p.voir({ zone: 'desert' });
  p.journal('Use target: bench_of_doom via CompositeTargetProvider');
  assert.deepEqual(machineAApprendre(p.m, 'contrebande', p.t, p.etat), { nom: 'bench_of_doom', genre: 'contrebande' });
  assert.equal(machineAApprendre(p.m, 'perso', p.t, p.etat), null);
  assert.equal(machineAApprendre(p.m, 'contrebande', p.t + 5 * MINUTE, p.etat), null);
  p.agir({ type: 'reglages/maj', valeurs: { suivi: { machines: { bench_of_doom: 'contrebande' } } } });
  p.attendre(MINUTE);
  p.journal('Use target: bench_of_doom via CompositeTargetProvider');
  assert.equal(p.etat.minuteurs.at(-1).type, 'contrebande');
  assert.equal(machineAApprendre(p.m, 'contrebande', p.t, p.etat), null, 'on ne redemande pas');
});

test('ramasser l’argent conclut la vente, même si l’écran n’a pas montré la fin', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.sac(45_000, 0);
  p.vente(45_000, 5_000, 0, 0);
  p.journal('Use target: buyer_cash_loot_point via CustomInteractionTargetProvider');
  assert.deepEqual(p.gains, [['ventes', 50_000]]);
  p.sac(50_000, 50_000);
  assert.deepEqual(p.gains, [['ventes', 50_000]]);
});

test('au lancement, le passé du journal dit où l’on est sans rien rejouer', () => {
  const p = partie();
  const passe = [[-9, 'NetworkStep - Changed on "InRealmNotInBattle".'], [-8, 'NetworkStep - Changed on "InBattle".'],
    [-7, 'Use target: sample_security_panel via SecurityPanelTargetProvider'], [-6, 'Use target: safe via LootNodeTargetProvider'],
    [-5, 'Use target: office_cabinet via LootNodeTargetProvider']];
  for (const [min, l] of passe) assert.deepEqual(surJournal(p.m, comprendre(`[Info] ${l}`), T + min * MINUTE, p.etat, true), []);
  p.attendre(1000);
  assert.equal(p.etat.ville.debut, T - 8 * MINUTE);
  assert.equal(p.etat.minuteurs.length, 0);
});

test('jeu fermé : la visite et la session s’arrêtent au dernier signe de vie', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.attendre(MINUTE);
  const dernier = p.t;
  p.attendre(9 * MINUTE, false);
  assert.ok(p.etat.ville.debut);
  p.attendre(2 * MINUTE, false);
  assert.deepEqual([p.etat.ville.debut, p.etat.session.fin], [null, dernier]);
  p.attendre(HEURE, false);
  assert.equal(p.dits.filter((d) => d.startsWith('Jeu fermé')).length, 1);
});

test('reprise après une longue absence : le sac d’hier ne fait pas un gain d’aujourd’hui', () => {
  const p = partie();
  p.voir({ zone: 'ville' });
  p.sac(5_000, 5_000);
  const e = { ...p.etat, vuA: p.t };
  assert.deepEqual(assainir(JSON.parse(JSON.stringify(e))).suivi, e.suivi, 'le suivi est gardé sur le disque');
  assert.equal(reprendre(e, p.t + 5 * MINUTE).suivi.porte, 5_000);
  assert.equal(reprendre(e, p.t + HEURE).suivi.porte, null);
  p.agir({ type: 'reglages/maj', valeurs: { suivi: { ecran: false } } });
  p.agir({ type: 'reglages/maj', valeurs: { suivi: { ecran: true } } });
  assert.equal(p.etat.suivi.porte, null);
});

test('un vieux message du journal ne contredit pas la mini-carte', () => {
  const m = creerMemoire();
  let etat = { ...etatInitial(), pret: true };
  const faire = (actions, t) => { for (const a of actions) etat = reduire(etat, a, t); return actions; };
  const t0 = 1_800_000_000_000;
  const ville = { fenetre: null, sac: null, billets: null, zone: 'ville' };
  faire(surEcran(m, ville, t0, etat), t0);
  faire(surEcran(m, ville, t0 + 700, etat), t0 + 700);
  assert.equal(etat.ville.debut, t0);
  // Le journal n'est lu qu'ensuite, et raconte ce qui a précédé.
  faire(surJournal(m, { type: 'lieu', ou: 'ailleurs' }, t0 - 60_000, etat, true), t0 + 900);
  assert.deepEqual(faire(surTemps(m, t0 + 1000, etat, true), t0 + 1000), []);
  assert.equal(etat.ville.debut, t0, 'toujours en ville');
  // En direct, en revanche, le journal sait avant tout le monde.
  faire(surJournal(m, { type: 'lieu', ou: 'ailleurs' }, t0 + 5000, etat), t0 + 5000);
  assert.equal(etat.ville.debut, null);
});
