import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Suivi, aligner, enGris } from '../public/suivi.js';

const L = 64, H = 90;
/** Une scène de brocante schématique : des rectangles posés au hasard, vus depuis (ox, oy). */
function scene(graine, ox = 0, oy = 0, lumiere = 0) {
  let s = graine;
  const hasard = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const boites = Array.from({ length: 40 }, () => [hasard() * 160 - 48, hasard() * 186 - 48, 6 + hasard() * 22, 6 + hasard() * 22, hasard() * 220]);
  const p = new Uint8ClampedArray(L * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    let v = 110;
    for (const [bx, by, bl, bh, c] of boites) if (x - ox >= bx && x - ox < bx + bl && y - oy >= by && y - oy < by + bh) v = c;
    p.fill(v + lumiere, 4 * (y * L + x), 4 * (y * L + x) + 3);
  }
  return enGris(p);
}

test('retrouve un déplacement, même si la lumière change', () => {
  const { dx, dy, ecart } = aligner(scene(7), scene(7, 3, -2, 15), L, H);
  assert.deepEqual([dx, dy], [3, -2]);
  assert.ok(ecart < 0.2);
});
test('deux scènes différentes ne se ressemblent pas', () => {
  assert.ok(aligner(scene(7), scene(99), L, H).ecart > 0.6);
});
test('une seule analyse tant que la scène ne change pas, une autre ensuite', () => {
  const s = new Suivi(L, H);
  let analyses = 0;
  const regarder = (image, fois = 1) => {
    let e;
    for (let i = 0; i < fois; i++) { e = s.voir(image); if (e.stable && e.nouveau && e.lisible) { s.ancrer(); analyses++; } }
    return e;
  };
  regarder(scene(7), 30);
  assert.equal(analyses, 1);
  for (let i = 1; i <= 8; i++) regarder(scene(7, i, 0));
  const e = regarder(scene(7, 8, 0), 10);
  assert.equal(e.dx, 8 / L); // les étiquettes suivent l'objet
  assert.equal(analyses, 1);
  regarder(scene(99), 20);
  assert.equal(analyses, 2);
});
test('objectif couvert : rien n’est envoyé', () => {
  const noir = enGris(new Uint8ClampedArray(L * H * 4));
  assert.equal(new Suivi(L, H).voir(noir).lisible, false);
});
