// Lance la vraie application avec un dossier de données jetable, et donne accès à ses deux fenêtres.
import { _electron } from 'playwright-core';
import electron from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Attend qu'une condition devienne vraie, et renvoie sa valeur. */
export async function jusqua(condition, quoi, delai = 8000) {
  const fin = Date.now() + delai;
  for (;;) {
    const v = await condition();
    if (v) return v;
    if (Date.now() > fin) throw new Error(`Toujours pas : ${quoi}`);
    await pause(50);
  }
}

export function dossierNeuf(t) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'perpete-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }));
  return d;
}

export async function lancer(t, dossier) {
  // Linux refuse le bac à sable de Chromium quand on est administrateur.
  const args = [...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), RACINE];
  const app = await _electron.launch({ executablePath: electron, args, env: { ...process.env, PERPETE_DONNEES: dossier }, locale: 'fr-FR' });
  const erreurs = [];
  const suivre = (page) => {
    page.setDefaultTimeout(8000);
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
    page.on('pageerror', (e) => erreurs.push(String(e.stack)));
  };
  app.windows().forEach(suivre);
  app.on('window', suivre);
  let ouverte = true;
  const fermer = async () => { if (ouverte) { ouverte = false; await app.close(); } };
  t.after(fermer);
  const page = (nom) => jusqua(() => app.windows().find((p) => p.url().includes(`${nom}.html`)), `la fenêtre ${nom}`);
  const fenetres = () => app.evaluate(({ BrowserWindow }) => Object.fromEntries(BrowserWindow.getAllWindows().map((f) => [
    f.webContents.getURL().includes('hud') ? 'hud' : 'panneau',
    { visible: f.isVisible(), devant: f.isAlwaysOnTop(), focalisable: f.isFocusable(), cadre: f.getBounds() },
  ])));
  const hud = await page('hud');
  const panneau = await page('panneau');
  await panneau.locator('main').waitFor();
  return { app, hud, panneau, page, fenetres, fermer, erreurs };
}

export async function commencer({ panneau, fenetres }) {
  await panneau.getByRole('button', { name: 'Commencer' }).click();
  await jusqua(async () => (await fenetres()).hud.visible, 'l’affichage en jeu visible');
  await panneau.getByRole('navigation').waitFor();
}
