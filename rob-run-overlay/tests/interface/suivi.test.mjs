// Le suivi automatique, de l'écran et du journal d'un faux jeu jusqu'à l'affichage et à la sauvegarde.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { commencer, dossierNeuf, jusqua, lancer, ouvrirFauxJeu, pause } from './aide.mjs';

const lireSauvegarde = (d) => JSON.parse(fs.readFileSync(path.join(d, 'partie.json'), 'utf8'));
const lignes = (...textes) => textes.map((x, i) => `[2026-11-24 03:46:0${i}.100] [${900 + i}]\n[Info] ${x}\nUnityEngine.Logger:Log(LogType, Object)\n\n`).join('');

/** La souris bouge sans cesse, comme dans un menu du jeu : le suivi regarde plus souvent. */
const bougerLaSouris = (a) => a.app.evaluate(({ screen }) => {
  let n = 0;
  screen.getCursorScreenPoint = () => ({ x: 100 + (++n % 2) * 50, y: 300 });
});
const texteDuHud = async (a) => (await a.hud.locator('#hud').innerText()).replaceAll('\u00A0', ' ');
const attendreHud = (a, motif, quoi) => jusqua(async () => motif.test(await texteDuHud(a)), `${quoi} dans l’affichage en jeu`, 15_000);

test('une visite en ville suivie toute seule, sans rien saisir', async (t) => {
  const d = dossierNeuf(t);
  const journal = dossierNeuf(t);
  fs.writeFileSync(path.join(journal, 'Player.log'), lignes('Role changed: Prisoner -> Settler'));
  const jeu = await ouvrirFauxJeu(t);
  await jeu.montrer('desert');
  const a = await lancer(t, d, { PERPETE_JOURNAL: journal });
  await bougerLaSouris(a);
  const activer = a.panneau.getByLabel('Suivre ma partie automatiquement');
  assert.equal(await activer.isChecked(), false, 'jamais activé sans le demander');
  await activer.check();
  await a.panneau.getByLabel('Argent en poche').fill('10k');
  await a.panneau.getByLabel('Argent en poche').press('Tab');
  await commencer(a);
  await a.panneau.keyboard.press('Escape');
  await jusqua(async () => !(await a.fenetres()).panneau.visible, 'le panneau fermé');

  await attendreHud(a, /Suivi automatique en marche/, 'le suivi en marche');
  await jeu.montrer('ville');
  await attendreHud(a, /Entrée en ville/, 'l’arrivée en ville');
  await jeu.montrer('sac-ville');
  await pause(2500);
  await jeu.montrer('vente');
  await pause(2500);
  await jeu.montrer('vente-apres');
  await attendreHud(a, /Vente comptée : 50 k\$/, 'la vente');
  await jeu.montrer('desert');
  await attendreHud(a, /Sortie de la ville/, 'la sortie');
  fs.appendFileSync(path.join(journal, 'Player.log'), lignes('Use target: cargo_charge_workbench_garden_bed via CompositeTargetProvider'));
  await attendreHud(a, /Minuteur lancé : Récolte/, 'le minuteur de la salle de culture');
  await jeu.montrer('bureau');
  await attendreHud(a, /Bureau lu : 924 k\$ dessus, 19 k\$ en banque/, 'le bureau de blanchiment');
  assert.deepEqual(a.erreurs, []);
  await a.fermer();

  const s = lireSauvegarde(d);
  assert.deepEqual(s.session.gains.map((g) => [g.methode, g.montant]), [['ventes', 49_500]]);
  assert.equal(s.argent.banque, 19_001);
  assert.ok(s.minuteurs.some((m) => m.type === 'recolte'));
  assert.equal(s.ville.debut, null);
});

test('Perpète lancé en pleine visite : le journal donne l’heure d’arrivée', async (t) => {
  const d = dossierNeuf(t);
  const journal = dossierNeuf(t);
  const ligne = (min, texte) => { const x = new Date(Date.now() - min * 60_000 - new Date().getTimezoneOffset() * 60_000).toISOString(); return `[${x.slice(0, 10)} ${x.slice(11, 23)}] [77]\n[Info] ${texte}\n`; };
  fs.writeFileSync(path.join(journal, 'Player.log'), ligne(15, 'Role changed: Settler -> Robber') + ligne(1, 'Item switched: a -> b'));
  fs.writeFileSync(path.join(d, 'partie.json'), JSON.stringify({ version: 1, pret: true, profil: {}, reglages: { suivi: { ecran: true, journal: true, vu: true } } }));
  const jeu = await ouvrirFauxJeu(t);
  await jeu.montrer('ville');
  const a = await lancer(t, d, { PERPETE_JOURNAL: journal });
  await bougerLaSouris(a);
  await attendreHud(a, /24:\d\d|25:00/, 'le temps qu’il reste, à 15 min de l’arrivée');
  assert.equal((await a.fenetres()).panneau.visible, false);
});

test('mise à jour depuis la 1.0 : le suivi est proposé, jamais imposé', async (t) => {
  const d = dossierNeuf(t);
  fs.writeFileSync(path.join(d, 'partie.json'), JSON.stringify({ version: 1, pret: true, profil: {}, argent: { liquide: 5000 }, reglages: { son: false } }));
  const a = await lancer(t, d);
  await jusqua(async () => (await a.fenetres()).panneau.visible, 'le panneau ouvert pour en parler');
  await a.panneau.getByText('Nouveau : je peux suivre ta partie tout seul').waitFor();
  await a.panneau.getByRole('button', { name: 'Voir le détail' }).click();
  await a.panneau.getByRole('main', { name: 'Réglages' }).waitFor();
  assert.equal(await a.panneau.getByLabel('Lire l’écran du jeu').isChecked(), false);
  assert.equal(await a.panneau.getByLabel('Lire le journal du jeu').isChecked(), false);
  await a.panneau.getByRole('button', { name: 'Non merci' }).click();
  await a.panneau.getByText('Nouveau : je peux suivre').waitFor({ state: 'detached' });
  await a.fermer();
  assert.deepEqual([lireSauvegarde(d).reglages.suivi.vu, lireSauvegarde(d).reglages.suivi.ecran, lireSauvegarde(d).reglages.son], [true, false, false]);

  const b = await lancer(t, d);
  await jusqua(async () => (await b.fenetres()).hud.visible, 'l’affichage en jeu');
  await pause(300);
  assert.equal((await b.fenetres()).panneau.visible, false, 'on ne le redemande pas');
});

test('jeu ouvert mais illisible, et journal absent : on dit quoi faire', async (t) => {
  const d = dossierNeuf(t);
  fs.writeFileSync(path.join(d, 'partie.json'), JSON.stringify({ version: 1, pret: true, profil: {}, reglages: { suivi: { ecran: true, journal: true, vu: true } } }));
  const jeu = await ouvrirFauxJeu(t, 'ROB RUN 1.2');
  await jeu.montrer(null);
  const a = await lancer(t, d, { PERPETE_JOURNAL: dossierNeuf(t) });
  await a.app.evaluate(({ app }) => { app.emit('second-instance'); });
  await a.panneau.getByText('Le journal du jeu ne s’écrit pas').waitFor({ timeout: 15_000 });
  await a.panneau.getByRole('button', { name: 'Voir pourquoi' }).click();
  await a.panneau.getByText(/Je ne trouve pas le journal du jeu.*-nolog/).waitFor();
  await a.panneau.getByText('Je commencerai à lire quand tu fermeras ce panneau').waitFor();
  assert.deepEqual(a.erreurs, []);
});

test('l’overlay cache le sac : un clic le met sous la mini-carte', async (t) => {
  const d = dossierNeuf(t);
  fs.writeFileSync(path.join(d, 'partie.json'), JSON.stringify({ version: 1, pret: true, profil: {}, reglages: { taille: 1.6, suivi: { ecran: true, journal: false, vu: true } } }));
  const a = await lancer(t, d);
  await a.app.evaluate(({ app }) => { app.emit('second-instance'); });
  await a.panneau.getByText('L’overlay cache une partie de ton sac').waitFor();
  await a.panneau.getByRole('button', { name: 'Le mettre sous la mini-carte' }).click();
  await a.panneau.getByText('L’overlay cache').waitFor({ state: 'detached' });
  const { hud } = await a.fenetres();
  assert.deepEqual([hud.cadre.x < 60, hud.cadre.y > 200], [true, true]);
});

test('machine inconnue : une question, et la réponse est retenue', async (t) => {
  const d = dossierNeuf(t);
  const journal = dossierNeuf(t);
  const fichier = path.join(journal, 'Player.log');
  fs.writeFileSync(fichier, lignes('Item switched: a -> b'));
  fs.writeFileSync(path.join(d, 'partie.json'), JSON.stringify({ version: 1, pret: true, profil: {}, possede: { terrain1: 1, contrebande: 1 }, reglages: { suivi: { ecran: false, journal: true, vu: true } } }));
  const a = await lancer(t, d, { PERPETE_JOURNAL: journal });
  await a.app.evaluate(({ app }) => { app.emit('second-instance'); });
  await a.panneau.getByRole('button', { name: 'Base' }).click();
  await a.panneau.getByText('Je lance le minuteur quand je te vois utiliser une machine').waitFor();
  await pause(1500);
  fs.appendFileSync(fichier, lignes('Use target: bench_of_doom via CompositeTargetProvider'));
  await pause(1500);
  await a.panneau.getByRole('button', { name: 'Contrebande' }).click();
  await a.panneau.getByText(/bench_of_doom.*Lancer le minuteur Contrebande à chaque fois/).waitFor();
  await a.panneau.getByRole('button', { name: 'Oui' }).click();
  await a.panneau.getByText('bench_of_doom').waitFor({ state: 'detached' });
  assert.deepEqual(a.erreurs, []);
  await a.fermer();
  assert.deepEqual(lireSauvegarde(d).reglages.suivi.machines, { bench_of_doom: 'contrebande' });
});

test('ce que je n’ai pas reconnu : un extrait du journal sans nom, et une image prise à la demande', async (t) => {
  const d = dossierNeuf(t);
  const journal = dossierNeuf(t);
  const moi = os.userInfo().username;
  fs.writeFileSync(path.join(journal, 'Player.log'), lignes('Use target: bench_of_doom via CompositeTargetProvider', `Loaded C:\\Users\\${moi}\\AppData\\save.dat`, 'player=Zorglub42 joined'));
  fs.writeFileSync(path.join(d, 'partie.json'), JSON.stringify({ version: 1, pret: true, profil: {}, reglages: { suivi: { ecran: true, journal: true, vu: true } } }));
  const jeu = await ouvrirFauxJeu(t);
  await jeu.montrer('menu');
  const a = await lancer(t, d, { PERPETE_JOURNAL: journal });
  await a.app.evaluate(({ app }) => { app.emit('second-instance'); });
  await a.panneau.getByRole('button', { name: 'Réglages' }).click();
  await a.panneau.getByText('Il manque quelque chose').click();
  const sortie = path.join(d, 'extrait.txt');
  await a.app.evaluate(({ dialog }, filePath) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath }); }, sortie);
  await a.panneau.getByRole('button', { name: 'Enregistrer un extrait du journal' }).click();
  await a.panneau.getByText('Extrait enregistré').waitFor();
  const texte = fs.readFileSync(sortie, 'utf8');
  assert.match(texte, /bench_of_doom/);
  assert.doesNotMatch(texte, /Zorglub42|AppData/);

  await a.panneau.getByRole('button', { name: 'Prendre une image dans 10' }).click();
  await jusqua(async () => !(await a.fenetres()).panneau.visible, 'le panneau fermé pour laisser voir le jeu');
  await attendreHud(a, /Image dans 10 s/, 'le compte à rebours de l’image');
  await attendreHud(a, /Image enregistrée/, 'l’image enregistrée');
  const images = fs.readdirSync(path.join(d, 'images'));
  assert.equal(images.length, 1);
  assert.match(images[0], /^ecran-.*\.png$/);
});
