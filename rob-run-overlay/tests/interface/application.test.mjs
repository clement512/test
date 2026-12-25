import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { commencer, dossierNeuf, jusqua, lancer, pause } from './aide.mjs';

const lireSauvegarde = (d) => JSON.parse(fs.readFileSync(path.join(d, 'partie.json'), 'utf8'));

test('premier lancement, puis relance : les données sont gardées', async (t) => {
  const d = dossierNeuf(t);
  const a = await lancer(t, d);
  let f = await jusqua(async () => { const x = await a.fenetres(); return x.panneau.visible && x; }, 'le panneau visible');
  assert.equal(f.hud.visible, false, 'pas d’affichage en jeu avant les premières réponses');

  await a.panneau.getByLabel('Jours').fill('2');
  await a.panneau.getByLabel('Jours').blur();
  await a.panneau.getByLabel('Argent en poche').fill('45k');
  await a.panneau.getByLabel('Argent en poche').press('Enter');
  await commencer(a);
  await a.panneau.getByRole('heading', { name: 'Achète la caméra d’action peu commune' }).waitFor();
  assert.equal(await a.panneau.getByRole('button', { name: 'Revenir en arrière' }).isDisabled(), true, 'on ne revient pas à l’accueil');

  f = await a.fenetres();
  const ecran = await a.app.evaluate(({ screen }) => screen.getPrimaryDisplay().bounds);
  assert.equal(f.hud.focalisable, false);
  assert.equal(f.hud.devant, true);
  assert.equal(f.hud.cadre.x + f.hud.cadre.width, ecran.x + ecran.width - 16, 'accroché en haut à droite');
  assert.equal(f.hud.cadre.y, ecran.y + 16);
  const hauteur = await a.hud.evaluate(() => document.getElementById('hud').getBoundingClientRect().height);
  assert.ok(Math.abs(f.hud.cadre.height - hauteur) <= 1, 'la fenêtre épouse son contenu');
  assert.match(await a.hud.locator('#hud').innerText(), /45\sk\$/);
  assert.deepEqual(a.erreurs, []);
  await a.fermer();

  assert.equal(lireSauvegarde(d).argent.liquide, 45_000);
  const b = await lancer(t, d);
  await jusqua(async () => (await b.fenetres()).hud.visible, 'l’affichage en jeu dès le lancement');
  await pause(300);
  assert.equal((await b.fenetres()).panneau.visible, false, 'le panneau reste fermé');
  assert.match(await b.hud.locator('#hud').innerText(), /Raid dans (4\sj\s23\sh|5\sj)/);
});

test('noter un gain, l’annuler, et le voir dans l’affichage en jeu', async (t) => {
  const a = await lancer(t, dossierNeuf(t));
  await commencer(a);
  await a.panneau.keyboard.press('g');
  await a.panneau.keyboard.type('1,2M');
  await a.panneau.keyboard.press('Enter');
  await a.hud.getByText('1,2 M$').waitFor();
  assert.match(await a.hud.locator('#hud').innerText(), /2\sans/);
  await a.panneau.locator('#annonce').getByRole('button', { name: 'Annuler' }).click();
  await jusqua(async () => /0\san/.test(await a.hud.locator('#hud').innerText()), 'le gain annulé');
  await a.panneau.locator('body').press('Control+z');
  await pause(200);
  await a.panneau.getByRole('heading', { level: 1 }).waitFor();
  assert.deepEqual(a.erreurs, []);
});

test('tous les onglets s’ouvrent au clavier, sans erreur ni débordement', async (t) => {
  const a = await lancer(t, dossierNeuf(t));
  await commencer(a);
  for (const largeur of [940, 720]) {
    await a.app.evaluate(({ BrowserWindow }, w) => BrowserWindow.getAllWindows().find((f) => f.webContents.getURL().includes('panneau')).setSize(w, 460), largeur);
    for (const [touche, nom] of ['Plan', 'Ville', 'Butin', 'Base', 'Collections', 'Gains', 'Réglages'].entries()) {
      await a.panneau.evaluate(() => document.activeElement.blur());
      await a.panneau.keyboard.press(String(touche + 1));
      await a.panneau.getByRole('main', { name: nom }).waitFor();
      const deborde = await a.panneau.evaluate(() => document.getElementById('contenu').scrollWidth - document.getElementById('contenu').clientWidth);
      assert.ok(deborde <= 0, `${nom} déborde de ${deborde} px à ${largeur} px de large`);
    }
    const entete = await a.panneau.evaluate(() => document.querySelector('header').offsetHeight);
    assert.ok(entete <= 150, `l’en-tête prend ${entete} px à ${largeur} px de large`);
  }
  assert.deepEqual(a.erreurs, []);
});

test('sauvegarde abîmée : reprise de la précédente, et on le dit', async (t) => {
  const d = dossierNeuf(t);
  const a = await lancer(t, d);
  await commencer(a);
  await a.panneau.getByLabel('Argent liquide').fill('300k');
  await a.panneau.getByLabel('Argent liquide').press('Enter');
  await jusqua(() => { try { return lireSauvegarde(d).argent.liquide === 300_000; } catch { return false; } }, 'l’argent enregistré');
  await a.fermer();
  fs.writeFileSync(path.join(d, 'partie.json'), '{"version":1,"arg');
  const b = await lancer(t, d);
  await b.panneau.getByText('Ta dernière sauvegarde était illisible').waitFor();
  await jusqua(async () => (await b.fenetres()).panneau.visible, 'le panneau ouvert pour prévenir');
  assert.ok(fs.existsSync(path.join(d, 'partie.illisible.json')));
});

test('exporter, tout perdre, puis reprendre la copie depuis l’accueil', async (t) => {
  const d = dossierNeuf(t);
  const copie = path.join(d, 'copie.json');
  const a = await lancer(t, d);
  await commencer(a);
  await a.panneau.getByLabel('Argent en banque').fill('750k');
  await a.panneau.getByLabel('Argent en banque').press('Enter');
  await a.app.evaluate(({ dialog }, filePath) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath }); }, copie);
  await a.panneau.getByRole('button', { name: 'Réglages' }).click();
  await a.panneau.getByRole('button', { name: 'Enregistrer une copie' }).click();
  await a.panneau.getByText('Copie enregistrée.').waitFor();
  await a.fermer();

  const b = await lancer(t, dossierNeuf(t));
  const choisir = (fichier) => b.app.evaluate(({ dialog }, x) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [x] }); }, fichier);
  fs.writeFileSync(path.join(d, 'autre.json'), '{"a":1}');
  await choisir(path.join(d, 'autre.json'));
  await b.panneau.getByRole('button', { name: 'Reprendre une sauvegarde' }).click();
  await b.panneau.getByText('Ce fichier n’est pas une sauvegarde Perpète.').waitFor();
  await choisir(copie);
  await b.panneau.getByRole('button', { name: 'Reprendre une sauvegarde' }).click();
  await jusqua(async () => (await b.fenetres()).hud.visible, 'l’affichage en jeu après la reprise');
  assert.match(await b.hud.locator('#hud').innerText(), /750\sk\$/);
});

test('panneau en fenêtre normale : recréé sur le même onglet, réglage gardé', async (t) => {
  const a = await lancer(t, dossierNeuf(t));
  await commencer(a);
  await a.panneau.getByRole('button', { name: 'Réglages' }).click();
  const ancien = a.panneau;
  await ancien.getByLabel('Garder le panneau ouvert sur un deuxième écran').check({ noWaitAfter: true }).catch(() => { /* la fenêtre se ferme aussitôt */ });
  await jusqua(() => ancien.isClosed(), 'l’ancienne fenêtre fermée');
  const nouveau = await a.page('panneau');
  await nouveau.getByRole('main', { name: 'Réglages' }).waitFor();
  const f = await jusqua(async () => { const x = await a.fenetres(); return x.panneau?.visible && x; }, 'la nouvelle fenêtre visible');
  assert.equal(f.panneau.devant, false);
  assert.equal(f.hud.devant, true);
  assert.equal(await nouveau.getByLabel('Garder le panneau ouvert sur un deuxième écran').isChecked(), true);
});

test('raccourcis déjà pris par un autre logiciel : on le dit, et on peut en changer', async (t) => {
  const a = await lancer(t, dossierNeuf(t));
  const pris = await a.app.evaluate(({ globalShortcut }) => ['F6', 'F7', 'F8', 'F9', 'F10'].every((k) => globalShortcut.isRegistered(k)));
  assert.equal(pris, true);
  const b = await lancer(t, dossierNeuf(t));
  await b.panneau.getByText('Déjà prise par une autre application').first().waitFor();
  await commencer(b);
  await b.panneau.getByText(/F6, F7, F8, F9 et F10 servent déjà à une autre application/).waitFor();
  await b.panneau.getByRole('button', { name: 'Changer de touche' }).click();
  await b.panneau.getByRole('button', { name: 'Changer : Ouvrir ou fermer le panneau' }).click();
  await b.panneau.keyboard.press('k');
  await b.panneau.getByText('Cette touche servirait aussi à jouer').waitFor();
  await b.panneau.keyboard.press('Control+Shift+F8');
  await b.panneau.getByText('Ctrl + Maj + F8').waitFor();
  assert.equal(await b.app.evaluate(({ globalShortcut }) => globalShortcut.isRegistered('Control+Shift+F8')), true);
});

test('aucun accès au réseau, même si la page le demande', async (t) => {
  let visites = 0;
  const serveur = http.createServer((_q, r) => { visites++; r.end('ok'); });
  await new Promise((r) => { serveur.listen(0, '127.0.0.1', r); });
  t.after(() => serveur.close());
  const url = `http://127.0.0.1:${serveur.address().port}/`;
  const a = await lancer(t, dossierNeuf(t));
  const reponse = await a.panneau.evaluate((u) => fetch(u).then(() => 'ouvert', () => 'refusé'), url);
  assert.equal(reponse, 'refusé');
  await a.panneau.evaluate((u) => { new Image().src = u; window.open(u); location.href = u; }, url);
  await pause(500);
  assert.equal(visites, 0);
  assert.match(a.panneau.url(), /^app:/);
  // Même le programme principal passe par la règle qui n'accepte que ses propres fichiers.
  const direct = await a.app.evaluate(({ session }, u) => session.defaultSession.fetch(u).then(() => 'ouvert', () => 'refusé'), url);
  assert.equal(direct, 'refusé');
  assert.equal(visites, 0);
});
