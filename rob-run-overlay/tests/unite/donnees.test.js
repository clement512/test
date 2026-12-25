import test from 'node:test';
import assert from 'node:assert/strict';
import { OBJETS } from '../../src/donnees/objets.js';
import { ACHATS, HYPOTHESES, METHODES } from '../../src/donnees/achats.js';
import { CIBLES, BOUCLES, QUARTIERS } from '../../src/donnees/cibles.js';
import { COLLECTIONS, TABLES } from '../../src/donnees/collections.js';
import { CONSEILS } from '../../src/donnees/conseils.js';
import { RECOMPENSES, CONFIANCE } from '../../src/donnees/regles.js';
import { SOURCES } from '../../src/donnees/sources.js';

const objets = new Map(OBJETS.map((o) => [o[0], o]));
const achats = new Map(ACHATS.map((a) => [a.id, a]));
const unique = (l) => assert.equal(new Set(l).size, l.length, 'doublon');

test('objets : identifiants et noms uniques, champs valides', () => {
  unique(OBJETS.map((o) => o[0]));
  unique(OBJETS.map((o) => o[1].toLowerCase()));
  for (const [id, fr, en, r, prix, cases, acheteur, genre] of OBJETS) {
    assert.ok(id && fr && en && genre, id);
    assert.match(r, /^[CPELX]$/, id);
    assert.ok(Number.isInteger(prix) && prix > 0, id);
    assert.ok(Number.isInteger(cases) && cases >= 1 && cases <= 12, id);
    assert.match(acheteur, /^[rc]$/, id);
  }
});

test('collections : 34 séries, pièces et caisses connues', () => {
  assert.equal(COLLECTIONS.length, 34);
  unique(COLLECTIONS.map((c) => c.id));
  for (const c of COLLECTIONS) {
    assert.ok(TABLES[c.table], c.id);
    for (const [piece, n, origine, ou] of c.pieces) {
      assert.ok(objets.has(piece), `${c.id} : ${piece}`);
      assert.ok(n >= 1 && ou);
      assert.match(origine, /^[mlh]$/);
    }
    unique(c.pieces.map((p) => p[0]));
  }
  for (const t of Object.values(TABLES)) {
    assert.equal(objets.get(t.caisse)[4], t.prix, t.nom);
    assert.ok(achats.has(t.achat), t.nom);
  }
});

test('cibles et boucles : références valides', () => {
  assert.equal(CIBLES.length, 28);
  unique(CIBLES.map((c) => c.id));
  const ids = new Set(CIBLES.map((c) => c.id));
  for (const c of CIBLES) {
    assert.ok(QUARTIERS.includes(c.quartier), c.id);
    assert.ok(objets.has(c.piece), c.id);
    assert.match(c.acces, /^(libre|foret|gros)$/);
  }
  for (const b of BOUCLES) for (const e of b.etapes) assert.ok(ids.has(e), `${b.id} : ${e}`);
});

test('achats : prérequis connus et sans boucle', () => {
  unique(ACHATS.map((a) => a.id));
  const visiter = (id, pile = []) => {
    assert.ok(achats.has(id), id);
    assert.ok(!pile.includes(id), `boucle : ${[...pile, id].join(' > ')}`);
    for (const r of achats.get(id).requis || []) visiter(r, [...pile, id]);
  };
  for (const a of ACHATS) {
    visiter(a.id);
    assert.ok(a.recherche >= 0 && a.achat > 0 && a.pourquoi && a.le, a.id);
  }
});

test('conseils, récompenses, hypothèses et sources', () => {
  for (const [id, [avis, raison]] of Object.entries(CONSEILS)) {
    assert.ok(objets.has(id), id);
    assert.match(avis, /^(vendre|garder|utiliser)$/);
    assert.ok(raison.length > 5);
  }
  const ans = RECOMPENSES.map((r) => r[0]);
  assert.deepEqual(ans, [...ans].sort((a, b) => a - b));
  for (const h of Object.values(HYPOTHESES)) assert.ok(CONFIANCE[h.confiance] && h.nom && h.note);
  unique(METHODES.map((m) => m.id));
  for (const s of SOURCES) assert.equal(new URL(s.url).protocol, 'https:');
});
