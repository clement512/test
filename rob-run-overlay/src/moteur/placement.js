// Où poser les fenêtres. Géométrie pure : elle ne connaît pas Electron.

const borner = (n, min, max) => Math.min(Math.max(n, min), Math.max(min, max));

/** Position d'une fenêtre accrochée à un coin de la zone, décalée de dx, dy, toujours visible en entier. */
export function placer({ coin, dx, dy }, taille, zone) {
  const droite = coin.endsWith('droite');
  const bas = coin.startsWith('bas');
  const x = droite ? zone.x + zone.width - taille.width - dx : zone.x + dx;
  const y = bas ? zone.y + zone.height - taille.height - dy : zone.y + dy;
  return {
    x: Math.round(borner(x, zone.x, zone.x + zone.width - taille.width)),
    y: Math.round(borner(y, zone.y, zone.y + zone.height - taille.height)),
    width: Math.round(taille.width),
    height: Math.round(taille.height),
  };
}

/** L'inverse : après un déplacement à la souris, quel coin est le plus proche et à quelle distance. */
export function accrocher(cadre, zone) {
  const g = cadre.x - zone.x;
  const d = zone.x + zone.width - (cadre.x + cadre.width);
  const h = cadre.y - zone.y;
  const b = zone.y + zone.height - (cadre.y + cadre.height);
  const horizontal = d < g ? 'droite' : 'gauche';
  const vertical = b < h ? 'bas' : 'haut';
  return {
    coin: `${vertical}-${horizontal}`,
    dx: Math.max(0, Math.round(Math.min(g, d))),
    dy: Math.max(0, Math.round(Math.min(h, b))),
  };
}

/** Décale un cadre juste à côté d'un obstacle, s'il y a la place. Sinon, il reste où il est. */
export function degager(cadre, obstacle, zone, marge = 16) {
  const croise = cadre.x < obstacle.x + obstacle.width && obstacle.x < cadre.x + cadre.width
    && cadre.y < obstacle.y + obstacle.height && obstacle.y < cadre.y + cadre.height;
  if (!croise) return cadre;
  const places = [obstacle.x - marge - cadre.width, obstacle.x + obstacle.width + marge]
    .filter((x) => x >= zone.x && x + cadre.width <= zone.x + zone.width)
    .sort((a, b) => Math.abs(a - cadre.x) - Math.abs(b - cadre.x));
  return places.length ? { ...cadre, x: places[0] } : cadre;
}

/** Le panneau : centré, jamais plus grand que l'écran, et jamais en plein écran. */
export function centrer(voulu, zone, marge = 40) {
  const width = Math.min(voulu.width, zone.width - 2 * marge);
  const height = Math.min(voulu.height, zone.height - 2 * marge);
  return {
    x: Math.round(zone.x + (zone.width - width) / 2),
    y: Math.round(zone.y + (zone.height - height) / 2),
    width: Math.round(width),
    height: Math.round(height),
  };
}
