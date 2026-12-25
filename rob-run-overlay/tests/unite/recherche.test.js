import test from 'node:test';
import assert from 'node:assert/strict';
import { chercher, presque, verdict, FICHE } from '../../src/moteur/recherche.js';
import { etatInitial } from '../../src/moteur/etat.js';

test('une lettre d’écart', () => {
  for (const [a, b] of [['chat', 'chat'], ['chat', 'chats'], ['chat', 'cat'], ['chat', 'chut'], ['chat', 'caht']]) assert.ok(presque(a, b), `${a} ${b}`);
  for (const [a, b] of [['chat', 'chien'], ['chat', 'tach'], ['abcd', 'badc']]) assert.ok(!presque(a, b), `${a} ${b}`);
});

test('trouve en français, en anglais, sans accent et avec une faute', () => {
  const premier = (t) => chercher(t)[0]?.id;
  assert.equal(premier('yacht'), 'yacht_key_1');
  assert.equal(premier('cle yacht'), 'yacht_key_1');
  assert.equal(premier('YACHT KEY'), 'yacht_key_1');
  assert.equal(premier('yahct'), 'yacht_key_1');
  assert.equal(premier('opaline'), 'journal_5');
  assert.equal(premier('big egg'), 'egg_faberge_1');
  assert.equal(chercher('zzzzzz').length, 0);
  assert.equal(chercher('', { limite: 3 }).length, 3);
});

test('verdict : prix selon la Notoriété et l’acheteur', () => {
  const e = etatInitial();
  const v = verdict(FICHE.get('yacht_key_1'), e);
  assert.equal(v.prix, 3_000_000);
  assert.equal(v.parCase, 750_000);
  assert.equal(v.avis, 'vendre');
  assert.equal(verdict(FICHE.get('collection_reward_cargo_24'), e).prix, 625_000);
});

test('verdict : garder une pièce seulement si la table est là et qu’elle manque', () => {
  const e = etatInitial();
  const f = FICHE.get('journal_5');
  assert.equal(verdict(f, e).avis, 'vendre');
  e.possede.collections4 = 1;
  assert.equal(verdict(f, e).avis, 'garder');
  e.collections.u8 = [1, 0, 0];
  assert.equal(verdict(f, e).avis, 'vendre');
});
