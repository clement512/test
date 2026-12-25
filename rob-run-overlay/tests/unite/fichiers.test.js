import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { creerStockage } from '../../src/principal/stockage.js';
import { CSP, resoudre, servir } from '../../src/principal/protocole.js';

const dossierNeuf = (t) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'perpete-'));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};

test('sauvegarde : écrite puis relue, avec la version précédente à côté', (t) => {
  const d = dossierNeuf(t);
  const s = creerStockage(d);
  assert.deepEqual(s.lire(), { donnees: null, origine: 'neuf' });
  assert.equal(s.ecrire({ n: 1 }), null);
  assert.equal(s.ecrire({ n: 2 }), null);
  assert.deepEqual(creerStockage(d).lire(), { donnees: { n: 2 }, origine: 'fichier' });
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, 'partie.precedent.json'), 'utf8')), { n: 1 });
  assert.ok(!fs.existsSync(path.join(d, 'partie.tmp')));
});

test('sauvegarde abîmée : on reprend la précédente et on garde l’illisible', (t) => {
  const d = dossierNeuf(t);
  const s = creerStockage(d);
  s.ecrire({ n: 1 });
  s.ecrire({ n: 2 });
  fs.writeFileSync(s.fichier, '{"n":2,');
  const relu = creerStockage(d);
  assert.deepEqual(relu.lire(), { donnees: { n: 1 }, origine: 'precedent' });
  assert.equal(fs.readFileSync(path.join(d, 'partie.illisible.json'), 'utf8'), '{"n":2,');
  // La copie de secours ne doit pas être remplacée par un fichier abîmé.
  assert.equal(relu.ecrire({ n: 3 }), null);
  assert.deepEqual(creerStockage(d).lire().donnees, { n: 3 });
});

test('sauvegarde impossible : le message remonte au lieu de planter', (t) => {
  const d = dossierNeuf(t);
  fs.writeFileSync(path.join(d, 'occupe'), '');
  assert.equal(typeof creerStockage(path.join(d, 'occupe')).ecrire({ n: 1 }), 'string');
});

test('fichiers de l’interface : rien en dehors des dossiers prévus', () => {
  const racine = path.resolve('src');
  assert.equal(resoudre(racine, 'app://perpete/ui/panneau.html#plan'), path.join(racine, 'ui', 'panneau.html'));
  for (const adresse of [
    'app://perpete/principal/main.js', 'app://perpete/../package.json', 'app://perpete/ui/../principal/main.js', 'app://perpete/ui/%2e%2e/principal/main.js',
    'app://perpete/ui/..%5cprincipal/main.js', 'app://perpete/ui/%00.js', 'app://perpete/', 'app://perpete/ui', 'app://perpete/ui/%ZZ.js',
    'app://autre/ui/panneau.html', 'https://perpete/ui/panneau.html', 'n’importe quoi',
  ]) assert.equal(resoudre(racine, adresse), null, adresse);
});

test('fichiers de l’interface : servis avec la règle qui interdit tout accès au réseau', async () => {
  const servirSrc = servir(path.resolve('src'));
  const ok = await servirSrc({ url: 'app://perpete/ui/hud.html' });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-security-policy'), CSP);
  assert.match(CSP, /default-src 'none'.*connect-src 'none'/);
  assert.equal((await servirSrc({ url: 'app://perpete/ui/absent.html' })).status, 404);
});
