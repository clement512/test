// Recherche d'objets pendant un braquage : quelques lettres suffisent, en français ou en anglais.
import { OBJETS } from '../donnees/objets.js';
import { COLLECTIONS, TABLES } from '../donnees/collections.js';
import { CONSEILS } from '../donnees/conseils.js';
import { prix } from './calculs.js';
import { normaliser } from './format.js';

export const RARETES = { C: 'commun', P: 'peu commun', E: 'épique', L: 'légendaire', X: 'exotique' };

const parObjet = new Map();
for (const c of COLLECTIONS) {
  c.pieces.forEach((p, i) => {
    if (!parObjet.has(p[0])) parObjet.set(p[0], []);
    parObjet.get(p[0]).push({ id: c.id, nom: c.nom, piece: i, quantite: p[1], table: c.table, caisse: TABLES[c.table].prix });
  });
}

const FICHES = OBJETS.map(([id, fr, en, rarete, base, cases, acheteur, genre]) => ({
  id, fr, en, rarete, base, cases, acheteur, genre,
  mots: [...new Set(`${normaliser(fr)} ${normaliser(en)}`.split(' '))],
  texte: ` ${normaliser(fr)} ${normaliser(en)}`,
  collections: parObjet.get(id) || [],
  conseil: CONSEILS[id] || null,
}));
export const FICHE = new Map(FICHES.map((f) => [f.id, f]));

/** Vrai si a et b ne diffèrent que d'une lettre (ajout, oubli, erreur ou inversion). */
export function presque(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const ra = a.length - i - j;
  const rb = b.length - i - j;
  if (ra <= 1 && rb <= 1) return true;
  return ra === 2 && rb === 2 && a[i] === b[i + 1] && a[i + 1] === b[i];
}

function noter(fiche, termes, souple) {
  let total = 0;
  for (const t of termes) {
    let n = 0;
    if (fiche.texte.startsWith(` ${t}`)) n = 6;
    else if (fiche.mots.includes(t)) n = 5;
    else if (fiche.mots.some((m) => m.startsWith(t))) n = 4;
    else if (t.length >= 3 && fiche.texte.includes(t)) n = 2;
    else if (souple && t.length >= 4 && fiche.mots.some((m) => presque(t, m) || presque(t, m.slice(0, t.length)))) n = 1;
    if (!n) return 0;
    total += n;
  }
  return total;
}

export function chercher(texte, { limite = 8, genre = null } = {}) {
  const termes = normaliser(texte).split(' ').filter(Boolean);
  const source = genre ? FICHES.filter((f) => f.genre === genre) : FICHES;
  if (!termes.length) return source.slice(0, limite);
  for (const souple of [false, true]) {
    const trouves = [];
    for (const f of source) {
      const n = noter(f, termes, souple);
      if (n) trouves.push([n, f]);
    }
    if (trouves.length) {
      trouves.sort((a, b) => b[0] - a[0] || b[1].base - a[1].base);
      return trouves.slice(0, limite).map((x) => x[1]);
    }
  }
  return [];
}

/** Que faire d'un objet : vendre, garder pour une collection en cours, ou s'en servir. */
export function verdict(fiche, etat) {
  const p = prix(fiche.base, fiche.acheteur, etat.profil.notoriete);
  const parCase = Math.round(p / fiche.cases);
  // Une pièce ne vaut la peine d'être gardée que si la table correspondante est là.
  const utiles = fiche.collections
    .filter((c) => etat.possede[TABLES[c.table].achat])
    .map((c) => ({ ...c, manque: c.quantite - (etat.collections[c.id]?.[c.piece] || 0) }))
    .filter((c) => c.manque > 0)
    .sort((a, b) => b.caisse - a.caisse);
  let avis = 'vendre';
  let raison = fiche.acheteur === 'c' ? 'Au contrebandier.' : 'Au receleur.';
  if (fiche.conseil) [avis, raison] = fiche.conseil;
  if (utiles.length) {
    avis = 'garder';
    raison = `Il t’en manque ${utiles[0].manque} pour « ${utiles[0].nom} ».`;
  }
  return { prix: p, parCase, avis, raison, collections: utiles };
}
