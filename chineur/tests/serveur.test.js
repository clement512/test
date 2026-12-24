import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';
import { fauxAnthropic, SOURCE } from './faux-anthropic.js';

let faux, enfant;
const PORT = 38417, BASE = `http://127.0.0.1:${PORT}`, PHOTO = '/9j/4AAQSkZJRg==';

before(async () => {
  faux = await fauxAnthropic();
  enfant = spawn(process.execPath, ['serveur/index.js'], {
    env: { ...process.env, PORT, CODE_ACCES: 'brocante-été', ANALYSES_PAR_JOUR: '4', ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: faux.url },
  });
  await new Promise((ok, ko) => { enfant.stdout.once('data', ok); enfant.once('exit', ko); });
});
after(() => { enfant.kill(); faux.serveur.close(); });

const poster = (route, corps, code = 'brocante-été') => fetch(`${BASE}/api/${route}`, {
  method: 'POST', body: JSON.stringify(corps), headers: { 'X-Code-Acces': encodeURIComponent(code) },
});
const lignes = async (rep) => (await rep.text()).trim().split('\n').map((l) => JSON.parse(l));

test('refuse sans le bon code', async () => {
  assert.equal((await poster('estimer', { id: 'aaaaaaaa', photos: [PHOTO] }, 'faux')).status, 401);
  assert.equal(faux.recues.length, 0);
});
test('refuse une demande invalide', async () => {
  for (const corps of [{}, { id: 'aaaaaaaa', photos: [] }, { id: 'aaaaaaaa', photos: ['<svg>'] }, { id: 'aaaaaaaa', photos: [PHOTO], prix: -1 }]) {
    assert.equal((await poster('estimer', corps)).status, 400);
  }
});
test('estime, reprend après une pause et écarte les sources inventées', async () => {
  const m = await lignes(await poster('estimer', { id: 'objet-001', photos: [PHOTO, PHOTO], prix: 12 }));
  assert.ok(m.some((x) => x.texte === 'Recherche de prix de revente'));
  assert.equal(m.at(-1).type, 'resultat');
  assert.deepEqual(m.at(-1).resultat.sources.map((s) => s.url), [SOURCE]);
  assert.equal(faux.recues.length, 2);
  assert.equal(faux.recues[1].messages.length, 2);
});
test('la même demande rend le même résultat sans nouvel appel payant', async () => {
  const m = await lignes(await poster('estimer', { id: 'objet-001', photos: [PHOTO] }));
  assert.equal(m.at(-1).type, 'resultat');
  assert.equal(faux.recues.length, 2);
});
test('mode direct : écarte les cadres vides et compte la dépense', async () => {
  const m = await lignes(await poster('direct', { id: 'direct-01', photos: [PHOTO], largeur: 800, hauteur: 1288 }));
  const { objets, depense } = m.at(-1).resultat;
  assert.deepEqual(objets.map((o) => o.nom), ['Moulin à café Peugeot', 'Vase en grès', 'Assiette dépareillée']);
  assert.ok(depense > 0);
  assert.equal(faux.recues.at(-1).tools, undefined);
});
test('décrit une photo, puis respecte la limite du jour', async () => {
  const m = await lignes(await poster('decrire', { id: 'photo-001', photos: [PHOTO] }));
  assert.equal(m.at(-1).resultat.texte_visible, 'PEUGEOT');
  await lignes(await poster('decrire', { id: 'photo-002', photos: [PHOTO] }));
  assert.equal((await poster('decrire', { id: 'photo-003', photos: [PHOTO] })).status, 429);
});
test('ne sert que le dossier public', async () => {
  assert.equal((await fetch(`${BASE}/`)).status, 200);
  for (const p of ['/..%2fpackage.json', '/%2e%2e/serveur/index.js', '/..%2fserveur%2findex.js', '/rien.js']) {
    assert.equal((await fetch(BASE + p)).status, 404, p);
  }
});
