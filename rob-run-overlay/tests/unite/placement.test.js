import test from 'node:test';
import assert from 'node:assert/strict';
import { placer, accrocher, centrer, degager, taillePhysique } from '../../src/moteur/placement.js';

const zone = { x: 100, y: 50, width: 1920, height: 1080 };
const taille = { width: 300, height: 200 };

test('chaque coin', () => {
  assert.deepEqual(placer({ coin: 'haut-gauche', dx: 16, dy: 16 }, taille, zone), { x: 116, y: 66, ...taille });
  assert.deepEqual(placer({ coin: 'bas-droite', dx: 16, dy: 16 }, taille, zone), { x: 1704, y: 914, ...taille });
});

test('reste visible même avec un décalage énorme ou un petit écran', () => {
  const p = placer({ coin: 'haut-droite', dx: 9000, dy: 9000 }, taille, zone);
  assert.ok(p.x >= zone.x && p.y + p.height <= zone.y + zone.height);
  const petit = placer({ coin: 'bas-droite', dx: 0, dy: 0 }, taille, { x: 0, y: 0, width: 200, height: 100 });
  assert.deepEqual([petit.x, petit.y], [0, 0]);
});

test('accrocher puis placer redonne la même position', () => {
  for (const [x, y] of [[110, 60], [1500, 70], [140, 900], [1700, 914], [900, 400]]) {
    const cadre = { x, y, ...taille };
    assert.deepEqual(placer(accrocher(cadre, zone), taille, zone), cadre);
  }
});

test('panneau à côté de l’affichage quand l’écran le permet', () => {
  const ouvrir = (largeur, coin, y = 64) => {
    const ecran = { x: 0, y: 0, width: largeur, height: 768 };
    const hud = placer({ coin, dx: 16, dy: 16 }, { width: 300, height: 340 }, ecran);
    return degager({ x: Math.round((largeur - 940) / 2), y, width: 940, height: 640 }, hud, ecran).x;
  };
  assert.equal(ouvrir(1920, 'haut-droite'), 490, 'rien ne gêne : il reste centré');
  assert.equal(ouvrir(1366, 'haut-droite'), 94);
  assert.equal(ouvrir(1366, 'bas-gauche'), 332);
  assert.equal(ouvrir(1280, 'haut-droite'), 8);
  assert.equal(ouvrir(1100, 'haut-droite'), 80, 'pas la place : il reste centré, par-dessus');
});

test('panneau centré, jamais plein écran', () => {
  const p = centrer({ width: 860, height: 600 }, zone);
  assert.deepEqual(p, { x: 630, y: 290, width: 860, height: 600 });
  const q = centrer({ width: 860, height: 600 }, { x: 0, y: 0, width: 800, height: 500 });
  assert.ok(q.width <= 720 && q.height <= 420);
});

test('taille réelle de l’écran, quel que soit l’agrandissement choisi dans Windows', () => {
  for (const [l, h, agrandissement] of [
    [1920, 1080, 1], [1920, 1080, 1.25], [1920, 1080, 1.5], [1920, 1080, 1.75], [2560, 1440, 1.25], [2560, 1440, 1.5],
    [2560, 1600, 1.5], [2560, 1600, 1.75], [2880, 1800, 1.75], [3440, 1440, 1.25], [3840, 2160, 2.25], [1366, 768, 1.25], [2256, 1504, 1.5],
  ]) {
    const size = { width: Math.ceil(l / agrandissement), height: Math.ceil(h / agrandissement) };
    assert.deepEqual(taillePhysique({ size, scaleFactor: agrandissement }), { width: l, height: h }, `${l} × ${h} à ${agrandissement}`);
  }
});
