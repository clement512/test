// Mise en forme et lecture des montants, durées et textes (français).
const NBSP = '\u00A0';
const entier = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** 1234567 -> « 1 234 567 $ » */
export function montant(n) {
  if (!Number.isFinite(n)) return `–${NBSP}$`;
  return entier.format(Math.round(n)).replace(/[\u202F\u00A0\s]/g, NBSP) + NBSP + '$';
}

/** 1234567 -> « 1,23 M$ », 412000 -> « 412 k$ », 950 -> « 950 $ » */
export function court(n) {
  if (!Number.isFinite(n)) return `–${NBSP}$`;
  const signe = n < 0 ? '−' : '';
  const a = Math.abs(n);
  const f = (v, d) => v.toFixed(d).replace(/\.?0+$/, '').replace('.', ',');
  if (a >= 999_500) {
    const v = a / 1e6;
    return `${signe}${f(v, v < 10 ? 2 : 1)}${NBSP}M$`;
  }
  if (a >= 10_000) return `${signe}${Math.round(a / 1000)}${NBSP}k$`;
  if (a >= 1_000) return `${signe}${f(a / 1000, 1)}${NBSP}k$`;
  return `${signe}${Math.round(a)}${NBSP}$`;
}

/**
 * Lit un montant tapé vite : « 1,2M », « 350k », « 1 200 000 », « 1.200.000 $ ».
 * Renvoie null si ce n'est pas un montant.
 */
export function lireMontant(texte) {
  if (typeof texte === 'number') return Number.isFinite(texte) && texte >= 0 ? Math.round(texte) : null;
  let s = String(texte ?? '').toLowerCase().replace(/[\s\u202F\u00A0$€_']/g, '');
  if (!s) return null;
  let mult = 1;
  const suffixe = s.match(/(k|m|mio|mil)$/);
  if (suffixe) {
    mult = suffixe[1] === 'k' || suffixe[1] === 'mil' ? 1e3 : 1e6;
    s = s.slice(0, -suffixe[1].length);
  }
  if (!/^\d+([.,]\d+)*$|^[.,]\d+$/.test(s)) return null;
  const seps = s.match(/[.,]/g) || [];
  if (seps.length > 1) {
    // « 1.200.000 » : que des milliers. « 1.200,50 » : le dernier séparateur est la décimale.
    const dernier = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
    const memes = seps.every((c) => c === seps[0]);
    if (memes) {
      if (!/^\d{1,3}([.,]\d{3})+$/.test(s)) return null;
      s = s.replace(/[.,]/g, '');
    } else {
      s = s.slice(0, dernier).replace(/[.,]/g, '') + '.' + s.slice(dernier + 1);
    }
  } else if (seps.length === 1) {
    const [, apres] = s.split(/[.,]/);
    // Sans suffixe, « 1.200 » veut dire 1200. Avec suffixe, « 1,200M » reste une décimale.
    s = mult === 1 && apres.length === 3 && !/^[.,]/.test(s) ? s.replace(/[.,]/, '') : s.replace(',', '.');
  }
  const n = Number(s) * mult;
  if (!Number.isFinite(n) || n > 1e12) return null;
  return Math.round(n);
}

/** Durée d'un minuteur : 3 725 000 ms -> « 1:02:05 », 65 000 -> « 1:05 ». */
export function chrono(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Durée lisible : « 2 j 4 h », « 3 h 05 », « 12 min », « moins d'une minute ». */
export function duree(ms) {
  if (!Number.isFinite(ms)) return '–';
  const min = Math.floor(Math.max(0, ms) / 60_000);
  if (min < 1) return 'moins d’une minute';
  const j = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (j) return h ? `${j}${NBSP}j ${h}${NBSP}h` : `${j}${NBSP}j`;
  if (h) return m ? `${h}${NBSP}h${NBSP}${String(m).padStart(2, '0')}` : `${h}${NBSP}h`;
  return `${m}${NBSP}min`;
}

/** Minuscules sans accents ni ponctuation, pour comparer une saisie rapide. */
export function normaliser(texte) {
  return String(texte ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function pluriel(n, mot, motPluriel = `${mot}s`) {
  return `${entier.format(n).replace(/[\u202F\u00A0\s]/g, NBSP)}${NBSP}${Math.abs(n) >= 2 ? motPluriel : mot}`;
}
