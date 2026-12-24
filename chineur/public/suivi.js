// Suivi de l'image en petit format gris. Il sert à deux choses, sans rien envoyer à l'IA :
// savoir si le téléphone est stable, et garder les étiquettes collées aux objets quand il bouge.
// Aucun accès au DOM : ce fichier est aussi testé avec Node.

/** Pixels RGBA -> luminosité centrée sur zéro, pour ignorer les variations d'exposition. */
export function enGris(rgba) {
  const g = new Float32Array(rgba.length / 4);
  let somme = 0;
  for (let i = 0; i < g.length; i++) {
    g[i] = 0.3 * rgba[4 * i] + 0.59 * rgba[4 * i + 1] + 0.11 * rgba[4 * i + 2];
    somme += g[i];
  }
  const m = somme / g.length;
  let contraste = 0;
  for (let i = 0; i < g.length; i++) { g[i] -= m; contraste += Math.abs(g[i]); }
  return { g, contraste: contraste / g.length };
}

/**
 * Cherche le décalage (dx, dy) tel que b(x + dx, y + dy) ressemble à a(x, y), autour de (dx0, dy0).
 * ecart : 0 pour deux images identiques, environ 1 ou plus pour deux images sans rapport.
 */
export function aligner(a, b, l, h, dx0 = 0, dy0 = 0, rayon = 4) {
  let mieux = { dx: dx0, dy: dy0, ecart: Infinity };
  for (let dy = dy0 - rayon; dy <= dy0 + rayon; dy++) {
    for (let dx = dx0 - rayon; dx <= dx0 + rayon; dx++) {
      const x0 = Math.max(0, -dx), x1 = Math.min(l, l - dx), y0 = Math.max(0, -dy), y1 = Math.min(h, h - dy);
      if ((x1 - x0) * (y1 - y0) < 0.4 * l * h) continue; // trop peu de recouvrement pour conclure
      let s = 0, n = 0;
      for (let y = y0; y < y1; y += 2) {
        for (let x = x0; x < x1; x += 2) { s += Math.abs(a.g[y * l + x] - b.g[(y + dy) * l + x + dx]); n++; }
      }
      const ecart = s / n / Math.max(4, (a.contraste + b.contraste) / 2);
      if (ecart < mieux.ecart) mieux = { dx, dy, ecart };
    }
  }
  return mieux;
}

const STABLE = 4;          // images de suite sans mouvement
const PERDU = 4;           // images de suite sans reconnaître la scène
const CONTRASTE_MIN = 5;   // en dessous : objectif couvert ou mur uni

/** Décide quand analyser. `voir` reçoit chaque petite image et rend l'état du moment. */
export class Suivi {
  constructor(l, h) { Object.assign(this, { l, h, avant: null, ancre: null, calmes: 0, perdus: 0, dx: 0, dy: 0 }); }

  voir(image) {
    const m = this.avant ? aligner(this.avant, image, this.l, this.h, 0, 0, 3) : { dx: 9, dy: 9, ecart: 9 };
    this.avant = image;
    this.calmes = Math.abs(m.dx) <= 1 && Math.abs(m.dy) <= 1 && m.ecart < 0.35 ? this.calmes + 1 : 0;
    if (this.ancre) {
      const a = aligner(this.ancre, image, this.l, this.h, this.dx, this.dy, 4);
      if (a.ecart < 0.6) { this.dx = a.dx; this.dy = a.dy; this.perdus = 0; }
      else if (++this.perdus >= PERDU) this.oublier();
    }
    const lisible = image.contraste >= CONTRASTE_MIN;
    const nouveau = !this.ancre || Math.abs(this.dx) > 0.3 * this.l || Math.abs(this.dy) > 0.3 * this.h;
    return { lisible, stable: this.calmes >= STABLE, nouveau, suivi: !!this.ancre, dx: this.dx / this.l, dy: this.dy / this.h };
  }

  /** L'image actuelle devient la référence : c'est elle qu'on envoie à l'IA. */
  ancrer() { this.ancre = this.avant; this.dx = this.dy = this.perdus = 0; return this.ancre; }
  oublier() { this.ancre = null; this.perdus = 0; }
}
