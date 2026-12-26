import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { creerSuiveur, dossiersDuJeu } from '../../src/principal/suiveur.js';

function dossier(t) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'perpete-journal-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
}

const deux = (n) => String(n).padStart(2, '0');
/** Une ligne comme le jeu les écrit, à l'heure donnée. */
const ligne = (t, texte) => {
  const d = new Date(t);
  return `[${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())} ${deux(d.getHours())}:${deux(d.getMinutes())}:${deux(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}] [1]\n[Info] ${texte}\nUnityEngine.Logger:Log(LogType, Object)\n\n`;
};

function suivre(t, d) {
  const recus = [];
  const passes = [];
  let maintenant = Date.now();
  const s = creerSuiveur({ dossiers: async () => [d], surMessages: (m, passe) => { recus.push(...m); passes.push(passe); }, maintenant: () => maintenant });
  return { s, recus, passes, textes: () => recus.map((m) => m.texte.replace('[Info] ', '')), avancer: (ms) => { maintenant += ms; }, get maintenant() { return maintenant; } };
}

test('suit le journal au fil de l’écriture, même coupé au milieu d’un accent', async (t) => {
  const d = dossier(t);
  const f = path.join(d, 'Player.log');
  const x = suivre(t, d);
  await x.s.tic();
  assert.equal(x.s.infos().fichier, null, 'pas encore de journal');

  fs.writeFileSync(f, ligne(x.maintenant, 'un'));
  await x.s.tic();
  const suite = Buffer.from(ligne(x.maintenant, 'déjà'));
  const coupe = suite.indexOf(0xc3) + 1;
  fs.appendFileSync(f, suite.subarray(0, coupe));
  await x.s.tic();
  fs.appendFileSync(f, suite.subarray(coupe));
  await x.s.tic();
  await x.s.tic();
  assert.deepEqual(x.textes(), ['un', 'déjà']);
  assert.equal(x.s.infos().fichier, f);
  assert.equal(x.s.infos().messages, 2);
});

test('le jeu redémarre : le nouveau journal est repris au début', async (t) => {
  const d = dossier(t);
  const f = path.join(d, 'Player.log');
  const x = suivre(t, d);
  fs.writeFileSync(f, ligne(x.maintenant, 'avant'));
  await x.s.tic();
  fs.renameSync(f, path.join(d, 'Player-prev.log'));
  await x.s.tic();
  assert.equal(x.s.infos().fichier, null);
  fs.writeFileSync(f, ligne(x.maintenant, 'après') + ligne(x.maintenant, 'encore'));
  await x.s.tic();
  assert.deepEqual(x.textes(), ['avant', 'après', 'encore']);

  fs.writeFileSync(f, ligne(x.maintenant, 'vidé'));
  await x.s.tic();
  assert.equal(x.textes().at(-1), 'vidé', 'même fichier, reparti de zéro');
  assert.deepEqual(x.passes, [true, true, false], 'seul ce qui était déjà écrit appartient au passé');
});

test('retrouve la bonne heure même si le jeu écrit dans un autre fuseau', async (t) => {
  const d = dossier(t);
  const x = suivre(t, d);
  const f = path.join(d, 'Player.log');
  fs.writeFileSync(f, ligne(x.maintenant - 2 * 3_600_000, 'ancien'));
  await x.s.tic();
  x.avancer(5000);
  fs.appendFileSync(f, ligne(x.maintenant - 2 * 3_600_000 - 3000, 'il y a 3 s') + ligne(x.maintenant - 2 * 3_600_000, 'à l’instant'));
  await x.s.tic();
  assert.deepEqual(x.recus.slice(1).map((m) => x.maintenant - m.heure), [3000, 0]);
});

test('un gros journal : seule la fin est lue au départ', async (t) => {
  const d = dossier(t);
  const x = suivre(t, d);
  const bloc = ligne(x.maintenant - 60_000, 'x'.repeat(200)).repeat(4000);
  fs.writeFileSync(path.join(d, 'Player.log'), ligne(x.maintenant - 90_000, 'le début') + bloc + bloc + bloc + bloc + bloc + ligne(x.maintenant, 'la fin'));
  await x.s.tic();
  assert.ok(!x.textes().includes('le début'));
  assert.equal(x.textes().at(-1), 'la fin');
});

test('trouve le dossier du jeu, même si l’éditeur change de nom', async (t) => {
  const d = dossier(t);
  fs.mkdirSync(path.join(d, 'Kefir Games', 'RobRun'), { recursive: true });
  fs.mkdirSync(path.join(d, 'Autre', 'Jeu'), { recursive: true });
  assert.deepEqual(await dossiersDuJeu(d), [path.join(d, 'Kefir', 'ROB RUN'), path.join(d, 'Kefir Games', 'RobRun')]);
  assert.deepEqual(await dossiersDuJeu(path.join(d, 'absent')), [path.join(d, 'absent', 'Kefir', 'ROB RUN')]);
});

test('extrait à partager : les deux journaux, sans rien de personnel, et rien n’est écrit chez le jeu', async (t) => {
  const d = dossier(t);
  const x = suivre(t, d);
  assert.equal(await x.s.extraire([]), null);
  fs.writeFileSync(path.join(d, 'Player-prev.log'), ligne(x.maintenant - 3_600_000, 'Change state: Idle -> Hidden'));
  fs.writeFileSync(path.join(d, 'Player.log'), ligne(x.maintenant, 'Loading C:/Users/Fantine/x') + ligne(x.maintenant, 'Fantine address=1.2.3.4'));
  await x.s.tic();
  const texte = await x.s.extraire(['Fantine']);
  assert.match(texte, /Change state: Idle -> Hidden/);
  assert.ok(!/Fantine|1\.2\.3\.4/.test(texte));
  assert.deepEqual(fs.readdirSync(d).sort(), ['Player-prev.log', 'Player.log']);
});
