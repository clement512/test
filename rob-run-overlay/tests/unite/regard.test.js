import test from 'node:test';
import assert from 'node:assert/strict';
import { creerRegard } from '../../src/principal/regard.js';

const RIEN = { fenetre: null, sac: null, billets: null, zone: null };
const VILLE = { ...RIEN, zone: 'ville' };
const SAC = { fenetre: 'sac', sac: 100, billets: 100, zone: 'ville' };

/** Un faux ordinateur : des fenêtres, une souris, et ce qu'on lirait sur l'écran. */
function poste() {
  const p = { t: 1_000_000, fenetres: ['ROB RUN'], souris: { x: 960, y: 540 }, ecran: VILLE, noir: false, panneau: false, enVille: false, vivant: false, presse: false, captures: [], lectures: [] };
  const regard = creerRegard({
    titres: async () => p.fenetres,
    souris: () => p.souris,
    capturer: async (ou) => { p.captures.push(ou); return { l: 64, h: 64, d: new Uint8Array(64 * 64 * 4).fill(p.noir ? 0 : 90), ecran: 7 }; },
    cache: () => p.panneau,
    enVille: () => p.enVille,
    vivant: () => p.vivant,
    lire: () => p.ecran,
    surLecture: (lu) => { p.lectures.push(lu); return p.presse; },
    maintenant: () => p.t,
  });
  /** Laisse passer du temps, quatre coups d'horloge par seconde. bouger : la souris bouge à chaque fois. */
  const passer = async (secondes, { bouger = false, lire = true } = {}) => {
    const avant = p.captures.length;
    for (let i = 0; i < secondes * 4; i++) {
      p.t += 250;
      if (bouger) p.souris = { x: 400 + (i % 2) * 50, y: 300 };
      await regard.tic(lire);
    }
    return p.captures.length - avant;
  };
  return Object.assign(p, { regard, passer, infos: () => regard.infos() });
}

test('sans le jeu, il ne regarde jamais l’écran', async () => {
  const p = poste();
  p.fenetres = ['ROB RUN - Steam', 'Forum ROB RUN : astuces', 'Bureau'];
  assert.equal(await p.passer(60, { bouger: true }), 0);
  assert.deepEqual([p.infos().statut, p.infos().ouvert], ['absent', false]);
  p.fenetres = ['ROB RUN™'];
  assert.ok(await p.passer(10) > 0);
  assert.equal(p.infos().statut, 'lu');
});

test('il regarde souvent quand une fenêtre du jeu est ouverte, rarement pendant l’action', async () => {
  const p = poste();
  await p.passer(10);
  assert.ok(await p.passer(60) <= 8, 'hors de la ville, toutes les 8 s');
  p.enVille = true;
  assert.ok(await p.passer(60) <= 3, 'en ville, toutes les 20 s');
  p.ecran = SAC;
  assert.ok(await p.passer(5, { bouger: true }) >= 6, 'la souris bouge : le sac est peut-être ouvert');
  await p.passer(10);
  assert.ok(await p.passer(20) <= 9, 'le sac reste ouvert sans rien de neuf');
  p.ecran = VILLE;
  await p.passer(3);
  assert.ok(await p.passer(40) <= 3, 'sac refermé, on ralentit');
  p.presse = true;
  await p.passer(20);
  assert.ok(await p.passer(5) >= 2, 'un doute à lever : on y revient vite');
});

test('derrière une autre fenêtre : un coup d’œil de temps en temps, et rien n’est retenu', async () => {
  const p = poste();
  p.fenetres = ['Perpète, affichage en jeu', 'Boîte de réception', 'ROB RUN'];
  p.ecran = RIEN;
  assert.ok(await p.passer(60) <= 5);
  assert.deepEqual([p.infos().statut, p.infos().devant, p.lectures.length], ['derriere', 'Boîte de réception', 0]);
  p.fenetres = ['Perpète, affichage en jeu', 'Un autre overlay', 'ROB RUN'];
  p.ecran = VILLE;
  await p.passer(30);
  assert.deepEqual([p.infos().statut, p.infos().devant], ['lu', null], 'lisible quand même : cette fenêtre est transparente');
});

test('fenêtre du jeu sous un autre nom : le journal prouve que le jeu tourne', async () => {
  const p = poste();
  p.fenetres = ['Perpète', 'RobRunClient', 'Bureau'];
  await p.passer(20);
  assert.deepEqual([p.infos().statut, p.captures.length], ['absent', 0]);
  p.vivant = true;
  await p.passer(30);
  assert.equal(p.infos().statut, 'lu');
  p.lectures.length = 0;
  p.fenetres = ['Boîte de réception', 'RobRunClient'];
  p.ecran = RIEN;
  await p.passer(30);
  assert.deepEqual([p.infos().statut, p.lectures.length], ['derriere', 0]);
});

test('panneau de Perpète ouvert : il attend, et garde ce qu’il savait', async () => {
  const p = poste();
  await p.passer(10);
  p.panneau = true;
  assert.equal(await p.passer(60, { bouger: true }), 0);
  assert.equal(p.infos().statut, 'lu');
});

test('image noire ou illisible : il le dit, sans crier au loup pendant un chargement', async () => {
  const p = poste();
  p.noir = true;
  await p.passer(30);
  assert.notEqual(p.infos().statut, 'noir');
  await p.passer(60);
  assert.equal(p.infos().statut, 'noir');
  p.noir = false;
  p.ecran = RIEN;
  await p.passer(60);
  assert.equal(p.infos().statut, 'attente');
  await p.passer(180);
  assert.equal(p.infos().statut, 'illisible');
  p.ecran = VILLE;
  await p.passer(10);
  assert.equal(p.infos().statut, 'lu');
});

test('plusieurs écrans : il suit la souris, puis retient l’écran où le jeu se lit', async () => {
  const p = poste();
  p.ecran = RIEN;
  p.souris = { x: 2500, y: 200 };
  await p.passer(2);
  assert.deepEqual(p.captures.at(-1), { x: 2500, y: 200 });
  p.ecran = VILLE;
  await p.passer(10);
  p.souris = { x: 10, y: 10 };
  await p.passer(10);
  assert.equal(p.captures.at(-1), 7);
  p.ecran = RIEN;
  await p.passer(40);
  assert.deepEqual(p.captures.at(-1), { x: 10, y: 10 }, 'plus rien à lire là : on repart de la souris');
});

test('journal seul : il regarde si le jeu est ouvert, jamais l’écran', async () => {
  const p = poste();
  assert.equal(await p.passer(60, { bouger: true, lire: false }), 0);
  assert.equal(p.infos().ouvert, true);
});

test('une capture refusée n’arrête rien', async () => {
  let essais = 0;
  let t = 0;
  const r = creerRegard({
    titres: async () => ['ROB RUN'], souris: () => ({ x: 0, y: 0 }), cache: () => false, enVille: () => false, maintenant: () => t,
    capturer: async () => { essais++; throw new Error('refus'); }, surLecture: () => assert.fail(),
  });
  for (let i = 0; i < 400; i++) { t += 250; await r.tic(true); }
  assert.ok(essais > 3);
  assert.equal(r.infos().statut, 'noir');
});
