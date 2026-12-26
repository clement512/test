// Lit les montants que le jeu affiche, sur une image de l'écran. Rien d'autre que du calcul ici :
// une image entre, des nombres sortent. L'image n'est ni gardée ni envoyée.
//
// Une image = { l, h, d } : largeur, hauteur, et 4 octets par point dans l'ordre bleu, vert, rouge, alpha.
import { CLASSES, POIDS } from './chiffres.js';

/** Hauteur d'un chiffre une fois la ligne mise à l'échelle, et marge au-dessus et au-dessous. */
const HAUT = 16;
const MARGE = 2;
export const LIGNES = HAUT + 2 * MARGE;
export const FENETRE = 16;

const CANAL = {
  gris: (r, v, b) => Math.min(r, v, b),
  citron: (r, v, b) => v - 0.4 * b,
  jaune: (r, v, b) => r - 0.6 * b,
};

/**
 * Le trait seul, de 0 à 1. Le fond peut changer d'une ligne à l'autre ou de gauche à droite :
 * on l'estime sur chaque ligne en effaçant tout ce qui est clair et étroit.
 */
export function encre(img, zone, teinte, hauteur) {
  const x0 = Math.max(0, Math.round(zone.x0));
  const y0 = Math.max(0, Math.round(zone.y0));
  const l = Math.min(img.l, Math.round(zone.x1)) - x0;
  const h = Math.min(img.h, Math.round(zone.y1)) - y0;
  if (l < 8 || h < 6) return null;
  const v = new Float32Array(l * h);
  const f = CANAL[teinte];
  const rayon = Math.max(6, Math.round(hauteur * 1.2));
  const brut = new Float32Array(l);
  const creux = new Float32Array(l);
  for (let y = 0; y < h; y++) {
    let i = ((y0 + y) * img.l + x0) * 4;
    for (let x = 0; x < l; x++, i += 4) brut[x] = f(img.d[i + 2], img.d[i + 1], img.d[i]);
    for (let x = 0; x < l; x++) {
      let m = Infinity;
      for (let k = Math.max(0, x - rayon), fin = Math.min(l - 1, x + rayon); k <= fin; k++) if (brut[k] < m) m = brut[k];
      creux[x] = m;
    }
    for (let x = 0; x < l; x++) {
      let m = -Infinity;
      for (let k = Math.max(0, x - rayon), fin = Math.min(l - 1, x + rayon); k <= fin; k++) if (creux[k] > m) m = creux[k];
      v[y * l + x] = Math.max(0, brut[x] - m);
    }
  }
  // Le trait le plus clair vaut 1 : on prend la moyenne des points les plus marqués, pas un seul.
  const n = Math.max(10, Math.round(0.18 * hauteur * hauteur));
  const forts = Float32Array.from(v).sort().subarray(-n);
  let force = 0;
  for (const x of forts) force += x / forts.length;
  if (force < 28) return null;
  for (let i = 0; i < v.length; i++) v[i] = Math.min(1, v[i] / force);
  return { v, l, h, x0, y0, force };
}

/** Haut et bas des chiffres, sans les pointes du « $ » qui dépassent. */
export function bande(e, hauteur) {
  const n = new Float32Array(e.h);
  for (let y = 0; y < e.h; y++) for (let x = 0; x < e.l; x++) n[y] += e.v[y * e.l + x] > 0.45 ? 1 : 0;
  let meilleur = null;
  // On cherche la bande de la hauteur attendue, à 20 % près, qui contient le plus de traits et rien autour.
  for (let H = Math.floor(hauteur * 0.84); H <= Math.ceil(hauteur * 1.18); H++) {
    for (let y = 1; y + H < e.h; y++) {
      let dedans = 0;
      for (let k = 0; k < H; k++) dedans += n[y + k];
      dedans /= H;
      const bord = (n[y] + n[y + H - 1]) / 2;
      const dehors = Math.max(n[y - 1], n[y + H]);
      const note = dedans + Math.min(bord, dedans) - 1.6 * dehors - 0.12 * dedans * Math.abs(H - hauteur);
      if (!meilleur || note > meilleur.note) meilleur = { y, H, note };
    }
  }
  return meilleur && meilleur.note > 0 ? { y0: meilleur.y, y1: meilleur.y + meilleur.H } : null;
}

/** Ramène la ligne à une hauteur fixe. `etirement` élargit la police étroite des grands montants. */
export function mettreALEchelle(e, y0, y1, etirement) {
  const py = (y1 - y0) / HAUT;
  const px = py / etirement;
  const l = Math.max(1, Math.round(e.l / px));
  const r = new Float32Array(LIGNES * l);
  // Moyenne pondérée des points voisins : elle lisse quand on réduit et relie quand on agrandit.
  const poids = (pas, n, total, origine) => {
    const portee = Math.max(1, pas);
    return Array.from({ length: total }, (_, i) => {
      const c = origine + (i + 0.5) * pas - 0.5;
      const liste = [];
      let somme = 0;
      for (let k = Math.ceil(c - portee); k <= Math.floor(c + portee); k++) {
        const p = 1 - Math.abs(k - c) / portee;
        if (p > 0) { somme += p; if (k >= 0 && k < n) liste.push([k, p]); }
      }
      return liste.map(([k, p]) => [k, p / somme]);
    });
  };
  const colonnes = poids(px, e.l, l, 0);
  const rangs = poids(py, e.h, LIGNES, y0 - MARGE * py);
  const tampon = new Float32Array(e.h * l);
  for (let y = 0; y < e.h; y++) for (let x = 0; x < l; x++) {
    let s = 0;
    for (const [k, p] of colonnes[x]) s += e.v[y * e.l + k] * p;
    tampon[y * l + x] = s;
  }
  for (let y = 0; y < LIGNES; y++) for (let x = 0; x < l; x++) {
    let s = 0;
    for (const [k, p] of rangs[y]) s += tampon[k * l + x] * p;
    r[y * l + x] = s;
  }
  return { v: r, l, px };
}

/** Pour chaque colonne : quel signe est centré ici ? Petit réseau de neurones, une couche cachée. */
function classer(ligne) {
  const { entree, sortie, a, b, c, d } = POIDS;
  const N = CLASSES.length;
  const res = new Float32Array(ligne.l * N);
  const x = new Float32Array(LIGNES * FENETRE);
  const cache = new Float32Array(entree);
  for (let col = 0; col < ligne.l; col++) {
    let plein = 0;
    for (let y = 0; y < LIGNES; y++) for (let k = 0; k < FENETRE; k++) {
      const p = col + k - FENETRE / 2;
      const v = p >= 0 && p < ligne.l ? ligne.v[y * ligne.l + p] : 0;
      x[y * FENETRE + k] = v;
      plein += v;
    }
    if (plein < 2) { res[col * N + N - 1] = 1; continue; }
    for (let j = 0; j < entree; j++) {
      let s = b[j];
      const base = j * x.length;
      for (let i = 0; i < x.length; i++) s += a[base + i] * x[i];
      cache[j] = s > 0 ? s : 0;
    }
    let max = -Infinity;
    const o = new Array(N);
    for (let j = 0; j < sortie; j++) {
      let s = d[j];
      for (let i = 0; i < entree; i++) s += c[j * entree + i] * cache[i];
      o[j] = s;
      if (s > max) max = s;
    }
    let total = 0;
    for (let j = 0; j < N; j++) total += (o[j] = Math.exp(o[j] - max));
    for (let j = 0; j < N; j++) res[col * N + j] = o[j] / total;
  }
  return res;
}

/** Suite des signes lus, de gauche à droite, avec leur centre (en points de l'image) et leur certitude. */
export function lireSignes(e, y0, y1, etirement) {
  const ligne = mettreALEchelle(e, y0, y1, etirement);
  const p = classer(ligne);
  const N = CLASSES.length;
  const signes = [];
  let cours = null;
  for (let c = 0; c <= ligne.l; c++) {
    let k = N - 1;
    if (c < ligne.l) for (let j = 0; j < N; j++) if (p[c * N + j] > p[c * N + k]) k = j;
    if (cours && cours.k !== k) {
      if (cours.n >= 2 || cours.max > 0.9) signes.push({ signe: CLASSES[cours.k], x: cours.sx / cours.s, sur: cours.max });
      cours = null;
    }
    if (k === N - 1) continue;
    const v = p[c * N + k];
    cours ||= { k, n: 0, max: 0, s: 0, sx: 0 };
    cours.n++;
    cours.s += v;
    cours.sx += v * (c + 0.5);
    cours.max = Math.max(cours.max, v);
  }
  return separer(signes).map((s) => ({ ...s, pas: s.x, x: e.x0 + s.x * ligne.px }));
}

/** Deux signes ne peuvent pas se chevaucher : s'ils sont trop proches, c'est le même, lu deux fois. On garde le plus sûr. */
export function separer(signes) {
  const r = [];
  for (const s of signes) {
    if (r.length && s.x - r.at(-1).x < 5) {
      if (s.sur > r.at(-1).sur) r[r.length - 1] = s;
    } else r.push(s);
  }
  return r;
}

/** « $1.234.567 » → 1234567. Tout ce qui n'est pas un montant bien formé est refusé. */
export function montant(texte) {
  const m = /^\$?(\d{1,3}(?:\.\d{3}){0,3})$/.exec(texte);
  return m && !/^0\d/.test(m[1]) ? Number(m[1].replaceAll('.', '')) : null;
}

/**
 * Lit un montant dans une zone. `rang` : haut et bas des chiffres dans l'image, quand on les connaît déjà.
 * Renvoie { valeur, sur, texte, fin } ou null si ce n'est pas un montant bien formé. fin : centre du dernier chiffre.
 */
export function lireMontant(img, zone, teinte, hauteur, etirement = 1, rang = null) {
  const e = encre(img, zone, teinte, hauteur);
  const b = e && (rang ? { y0: rang[0] - e.y0, y1: rang[1] - e.y0 } : bande(e, hauteur));
  if (!b) return null;
  let signes = lireSignes(e, b.y0, b.y1, etirement);
  // Une icône (carte, point d'interrogation) peut suivre le montant : on s'arrête avant.
  while (signes.length && signes.at(-1).signe === '#') signes.pop();
  const coupure = signes.findLastIndex((s) => s.signe === '#');
  if (coupure >= 0) signes = signes.slice(coupure + 1);
  // Un grand vide sépare le montant de son étiquette.
  for (let i = signes.length - 1; i > 0; i--) if (signes[i].pas - signes[i - 1].pas > 17) { signes = signes.slice(i); break; }
  const texte = signes.map((s) => s.signe).join('');
  const valeur = montant(texte);
  if (valeur === null) return null;
  return { valeur, texte, sur: Math.min(...signes.map((s) => s.sur)), fin: signes.at(-1).x };
}

// --- Où se trouve quoi ---

/**
 * L'interface du jeu garde ses proportions : elle tient dans un cadre 16:9 au plus, collé à droite, centré en hauteur.
 * Les cotes ci-dessous sont celles d'un écran 1920 × 1080. Règle relevée sur des captures 16:9, 16:10, 4:3 et 21:9.
 */
export function cadre(l, h) {
  const m = l / h >= 16 / 9 ? 0.95 : 0.3;
  const s = (l / 1920) ** (1 - m) * (h / 1080) ** m;
  const droite = Math.min(l, l / 2 + 960 * s);
  return { s, gauche: Math.max(0, l / 2 - 960 * s), droite, milieu: h / 2 };
}

const placer = (c, [x0, y0, x1, y1], dx = 0, dy = 0) => ({
  x0: c.droite - (1920 - x0) * c.s + dx,
  x1: c.droite - (1920 - x1) * c.s + dx,
  y0: c.milieu + (y0 - 540) * c.s + dy,
  y1: c.milieu + (y1 - 540) * c.s + dy,
});

const estCitron = (r, v, b) => v > 165 && v > r * 1.06 && r > v * 0.55 && b < v * 0.5;

/** Un rectangle vert citron à la place attendue, à quelques points près. Renvoie son décalage, ou null. */
function chercherCitron(img, c, attendu) {
  const jeu = 16 * c.s;
  const z = placer(c, attendu);
  const x0 = Math.max(0, Math.floor(z.x0 - jeu));
  const x1 = Math.min(img.l, Math.ceil(z.x1 + jeu));
  const y0 = Math.max(0, Math.floor(z.y0 - jeu));
  const y1 = Math.min(img.h, Math.ceil(z.y1 + jeu));
  const L = z.x1 - z.x0;
  const H = z.y1 - z.y0;
  const rangs = new Uint32Array(Math.max(0, y1 - y0));
  const cols = new Uint32Array(Math.max(0, x1 - x0));
  for (let y = y0; y < y1; y++) for (let x = x0, i = (y * img.l + x0) * 4; x < x1; x++, i += 4) {
    if (estCitron(img.d[i + 2], img.d[i + 1], img.d[i])) { rangs[y - y0]++; cols[x - x0]++; }
  }
  const bords = (t, seuil) => [t.findIndex((n) => n >= seuil), t.findLastIndex((n) => n >= seuil) + 1];
  const [h0, h1] = bords(rangs, L * 0.45);
  const [l0, l1] = bords(cols, H * 0.45);
  if (h0 < 0 || l0 < 0 || Math.abs(h1 - h0 - H) > 5 * c.s || Math.abs(l1 - l0 - L) > 9 * c.s) return null;
  return { dx: (x0 + l0 - z.x0 + x0 + l1 - z.x1) / 2, dy: (y0 + h0 - z.y0 + y0 + h1 - z.y1) / 2 };
}

const PETIT = 11.7;
const ETROIT = 1.45;

/** Lecture sûre d'un montant du jeu, ou null. */
const lire = (img, c, zone, teinte, hauteur, etirement, d, rang = null) => {
  const m = lireMontant(img, placer(c, zone, d.dx, d.dy), teinte, hauteur * c.s, etirement, rang);
  return m && m.sur >= 0.8 ? m : null;
};

/** Total affiché en haut du sac : objets et liquide. */
export function lireSac(img, c = cadre(img.l, img.h), d = { dx: 0, dy: 0 }) {
  const m = lire(img, c, [1405, 147, 1549.5, 183], 'gris', PETIT, 1, d);
  return m && m.texte[0] === '$' ? m.valeur : null;
}

/** Billets dans les cases du sac : chaque liasse porte son montant en bas à droite. */
export function lireBillets(img, c = cadre(img.l, img.h), d = { dx: 0, dy: 0 }) {
  let total = 0;
  for (let rang = 0; rang < 9; rang++) for (let col = 0; col < 6; col++) {
    const x = 1115.8 + 75.9 * col;
    const y = 192.8 + 75.9 * rang;
    const chiffres = placer(c, [x + 67, y + 54, x + 67, y + 65.6], d.dx, d.dy);
    const m = lire(img, c, [x + 3, y + 50, x + 74, y + 75], 'gris', PETIT, 1, d, [chiffres.y0, chiffres.y1]);
    // Un montant touche le bord droit de sa case : le dessin d'un objet peut ressembler à des chiffres, mais pas là.
    if (m && m.texte[0] === '$' && Math.abs(m.fin - chiffres.x0) < 3.5 * c.s) total += m.valeur;
  }
  return total;
}

/** Le sac et ses billets. billets : null si le sac n'est pas à l'écran. */
function lireContenu(img, c, d) {
  const sac = lireSac(img, c, d);
  return { sac, billets: sac === null ? null : lireBillets(img, c, d) };
}

/** Fenêtre de vente : coût des objets, bonus, montant de l'affaire. Les trois doivent tomber juste. */
export function lireVente(img, c = cadre(img.l, img.h)) {
  const bouton = chercherCitron(img, c, [610, 876, 1060, 918]);
  const d = bouton || { dx: 0, dy: 0 };
  const total = lire(img, c, [925, 806, 1057, 852], 'jaune', 19.6, ETROIT, d);
  if (!total || total.texte[0] !== '$') return null;
  const cout = lire(img, c, [925, 752, 1057, 785], 'gris', PETIT, 1, d);
  const bonus = lire(img, c, [925, 776, 1057, 809], 'gris', PETIT, 1, d);
  if (!cout || !bonus || cout.valeur + bonus.valeur !== total.valeur) return null;
  return { fenetre: 'vente', cout: cout.valeur, bonus: bonus.valeur, total: total.valeur, ...lireContenu(img, c, d) };
}

/** Bureau de blanchiment : argent sale posé dessus, argent propre à retirer, compte en banque. */
export function lireBureau(img, c = cadre(img.l, img.h)) {
  let d = chercherCitron(img, c, [683, 191, 871, 230]);
  const onglet = d ? 'stock' : 'blanchiment';
  d ||= chercherCitron(img, c, [879, 191, 1067, 230]);
  if (!d) return null;
  const sale = lire(img, c, [760, 266, 988, 324], 'citron', 26.4, ETROIT, d);
  const banque = lire(img, c, [925, 665, 1067, 699], 'jaune', PETIT, 1, d);
  if (!sale || sale.texte[0] !== '$' || !banque || banque.texte[0] === '$') return null;
  const lu = { fenetre: 'bureau', onglet, sale: sale.valeur, banque: banque.valeur, propre: null, actif: null, ...lireContenu(img, c, d) };
  if (onglet === 'blanchiment') {
    const propre = lire(img, c, [760, 500, 990, 556], 'jaune', 21.6, ETROIT, d);
    lu.propre = propre && propre.texte[0] !== '$' ? propre.valeur : null;
    // Pendant le blanchiment, le bouton est gris avec un texte vert. À l'arrêt, il est vert.
    const part = partCitron(img, placer(c, [690, 366, 1058, 398], d.dx, d.dy));
    lu.actif = part > 0.45 ? false : part > 0.02 ? true : null;
  }
  return lu;
}

function partCitron(img, z) {
  let n = 0;
  let total = 0;
  for (let y = Math.max(0, Math.round(z.y0)); y < Math.min(img.h, z.y1); y++) {
    for (let x = Math.max(0, Math.round(z.x0)); x < Math.min(img.l, z.x1); x++) {
      const i = (y * img.l + x) * 4;
      total++;
      if (estCitron(img.d[i + 2], img.d[i + 1], img.d[i])) n++;
    }
  }
  return total ? n / total : 0;
}

/**
 * Ville ou désert, d'après les couleurs de la mini-carte : crème, bleu-vert et gris en ville, brun ailleurs.
 * null si la mini-carte n'est pas là (menu principal, chargement, verdict).
 */
export function lireZone(img) {
  const { s, gauche } = cadre(img.l, img.h);
  const n = { clair: 0, gris: 0, brun: 0 };
  const total = 24 * 28;
  for (let j = 0; j < 24; j++) for (let k = 0; k < 28; k++) {
    const i = (Math.round((47 + j * 7) * s) * img.l + Math.round(gauche + (50 + k * 7.2) * s)) * 4;
    const [b, v, r] = [img.d[i], img.d[i + 1], img.d[i + 2]];
    if ((r > 228 && v > 210 && b > 150 && r >= v - 6 && v >= b - 6) || (b > r * 1.3 && v > r * 1.25 && v > 130)) n.clair++;
    else if (Math.max(r, v, b) - Math.min(r, v, b) < 16 && r > 125) n.gris++;
    else if (r > 90 && r < 235 && r > v * 1.13 && v > b * 1.2 && r - b > 30) n.brun++;
  }
  if (n.clair > 0.2 * total && n.clair + n.gris > 0.7 * total && n.brun < 0.12 * total) return 'ville';
  return n.brun > 0.45 * total && n.clair < 0.1 * total ? 'desert' : null;
}

/** Tout ce qu'on sait lire sur une image du jeu. */
export function lireEcran(img) {
  const c = cadre(img.l, img.h);
  const zone = lireZone(img);
  const lu = lireVente(img, c) || lireBureau(img, c) || lireContenu(img, c, { dx: 0, dy: 0 });
  return { fenetre: lu.sac === null ? null : 'sac', ...lu, zone };
}

/** Les endroits de l'écran où l'on lit, en cotes 1920 × 1080. */
const ENDROITS = { sac: [1115, 147, 1571, 876], vente: [610, 752, 1060, 918], bureau: [683, 191, 1067, 699] };

/** Ce qu'un rectangle posé sur l'écran empêche de lire. Rectangle et écran en points de l'image. */
export function endroitsCaches({ x0, y0, x1, y1 }, l, h) {
  const c = cadre(l, h);
  const zones = Object.entries(ENDROITS).map(([nom, z]) => [nom, placer(c, z)]);
  zones.push(['carte', { x0: c.gauche + 43 * c.s, x1: c.gauche + 255 * c.s, y0: 40 * c.s, y1: 221 * c.s }]);
  return zones.filter(([, z]) => x0 < z.x1 && z.x0 < x1 && y0 < z.y1 && z.y0 < y1).map(([nom]) => nom);
}

/** Un écran tout noir : le plein écran exclusif refuse parfois de se laisser regarder. */
export function toutNoir({ l, h, d }) {
  for (let y = h >> 5; y < h; y += h >> 4) for (let x = l >> 5; x < l; x += l >> 4) {
    const i = (y * l + x) * 4;
    if (d[i] > 6 || d[i + 1] > 6 || d[i + 2] > 6) return false;
  }
  return true;
}
