// Calculs du jeu : peine, prix, production, blanchiment. Fonctions pures, sans horloge cachée.
import {
  PEINE, NOTORIETE, CENTRE_DE_VENTE, CULTURE, CONTREBANDE, LABO, BLANCHIMENT, HEURE, JOUR, SERVEUR, RECOMPENSES,
} from '../donnees/regles.js';

export const borner = (n, min, max) => Math.min(max, Math.max(min, n));

/** Années de prison garanties pour une valeur donnée (version prudente, sans l'année offerte). */
export function anneesPour(valeur, detteLenny = false) {
  const base = Math.min(PEINE.plafondServeur, Math.floor(Math.max(0, valeur) / PEINE.dollarsParAn));
  return { base, dette: detteLenny ? PEINE.dette.ans : 0, total: base + (detteLenny ? PEINE.dette.ans : 0) };
}

/** Ce qu'il manque pour l'année suivante, ou 0 au plafond. */
export function resteAvantAnnee(valeur) {
  const { base } = anneesPour(valeur);
  if (base >= PEINE.plafondServeur) return 0;
  return (base + 1) * PEINE.dollarsParAn - Math.max(0, valeur);
}

export function prochaineRecompense(annees) {
  const r = RECOMPENSES.find(([a]) => a > annees);
  return r ? { annees: r[0], nom: r[1], manque: r[0] - annees } : null;
}

/** Nombre de serveurs à finir (et donc de jours au minimum) pour atteindre un total d'années. */
export function serveursRestants(annees, cible = PEINE.derniereRecompense) {
  return Math.max(0, Math.ceil((cible - annees) / PEINE.plafondServeur));
}

/** Prix d'un objet chez son acheteur. acheteur : 'r' receleur, 'c' contrebandier. */
export function prix(base, acheteur, notoriete = 1) {
  const table = acheteur === 'c' ? NOTORIETE.contrebandier : NOTORIETE.receleur;
  return Math.round(base * table[borner(Math.trunc(notoriete) || 1, 1, 5) - 1]);
}

export const bonusCentre = (district) => CENTRE_DE_VENTE.bonus[borner(district || 0, 0, 3)];

/**
 * Production de la salle de culture.
 * tables : [{ ventilateur, pompe, lampe }], plants : { P, E, L }.
 * Les meilleurs plants vont sur les tables les plus rapides.
 */
export function culture({ nbTables = 0, ventilateurs = 0, pompes = 0, lampes = 0, plants = {}, notoriete = 1 }) {
  const n = borner(Math.trunc(nbTables) || 0, 0, CULTURE.tablesMax);
  const tables = Array.from({ length: n }, (_, i) => {
    let bonus = 0;
    if (i < ventilateurs) bonus += CULTURE.bonus.ventilateur;
    if (i < pompes) bonus += CULTURE.bonus.pompe;
    if (i < lampes) bonus += CULTURE.bonus.lampe;
    return { vitesse: 1 + bonus, duree: CULTURE.duree / (1 + bonus) };
  }).sort((a, b) => b.vitesse - a.vitesse);
  const file = [];
  for (const r of ['L', 'E', 'P']) for (let i = 0; i < Math.max(0, Math.trunc(plants[r]) || 0); i++) file.push(r);
  const places = n * CULTURE.plantsParTable;
  let parHeure = 0;
  let parRecolte = 0;
  for (let i = 0; i < Math.min(places, file.length); i++) {
    const t = tables[Math.floor(i / CULTURE.plantsParTable)];
    const valeur = CULTURE.colisParPlant * prix(CULTURE.prixColis[file[i]], 'r', notoriete);
    parRecolte += valeur;
    parHeure += valeur * t.vitesse;
  }
  return {
    places,
    plantes: Math.min(places, file.length),
    enTrop: Math.max(0, file.length - places),
    libres: Math.max(0, places - file.length),
    parRecolte,
    parHeure,
    duree: tables.length ? Math.max(...tables.map((t) => t.duree)) : CULTURE.duree,
  };
}

/** Un plant garde plus de valeur à la base que revendu, si on peut encore le récolter assez de fois. */
export function planterOuVendre({ rarete, notoriete, heuresRestantes }) {
  const parHeure = CULTURE.colisParPlant * prix(CULTURE.prixColis[rarete], 'r', notoriete);
  const vente = prix({ P: 20_000, E: 30_000, L: 40_000 }[rarete], 'c', notoriete);
  const heuresPourEgaler = vente / parHeure;
  return { parHeure, vente, heuresPourEgaler, planter: heuresRestantes > heuresPourEgaler };
}

export function contrebande({ etiquettes = 0, notoriete = 1 }) {
  const bonus = etiquettes >= 2 ? CONTREBANDE.bonus.etiquettes2 : etiquettes === 1 ? CONTREBANDE.bonus.etiquettes1 : 0;
  const duree = CONTREBANDE.duree / (1 + bonus);
  const gain = prix(CONTREBANDE.vente, 'c', notoriete) - CONTREBANDE.achat;
  return { duree, gain, parHeure: gain * (HEURE / duree) };
}

/** Labo de niveau 1 (0), 2 (1) ou 3 (2). Répartition des raretés : 70 % / 25 % / 5 % (à confirmer). */
export function labo({ niveau = 0, notoriete = 1, repartition = { P: 0.7, E: 0.25, L: 0.05 } }) {
  const r = LABO.reacteurs[borner(niveau, 0, 2)];
  const cristal = Object.entries(repartition).reduce((s, [k, p]) => s + p * prix(LABO.prixCristal[k], 'c', notoriete), 0);
  const parHeure = 60 / r.minutes;
  const reactifs = parHeure / r.concentresParReactif;
  return { cristauxParHeure: parHeure, reactifsParHeure: reactifs, valeurCristal: cristal, parHeure: parHeure * cristal };
}

/** Durée de blanchiment d'une somme, en ms. bonus : somme des compteuses. correction : temps réel / temps calculé. */
export function dureeBlanchiment(somme, bonus = 0, correction = 1) {
  if (!(somme > 0)) return 0;
  const X = BLANCHIMENT.sommes.map(Math.log);
  const x = Math.log(somme);
  const interpoler = (temps) => {
    const Y = temps.map(Math.log);
    let i = X.findIndex((v) => x <= v);
    if (i === -1) i = X.length - 1;
    i = Math.max(1, i);
    const pente = (Y[i] - Y[i - 1]) / (X[i] - X[i - 1]);
    return Y[i - 1] + pente * (x - X[i - 1]);
  };
  const L = BLANCHIMENT.minutes;
  const b = borner(bonus, 0, L[L.length - 1].bonus);
  let k = L.findIndex((l) => b <= l.bonus);
  k = Math.max(1, k);
  const [bas, haut] = [L[k - 1], L[k]];
  const t = (b - bas.bonus) / (haut.bonus - bas.bonus);
  const minutes = Math.exp(interpoler(bas.temps) * (1 - t) + interpoler(haut.temps) * t);
  return minutes * 60_000 * correction;
}

/** Somme maximale qu'on peut blanchir dans le temps donné (recherche par dichotomie). */
export function blanchissableEn(ms, bonus = 0, correction = 1) {
  if (!(ms > 0)) return 0;
  let bas = 0;
  let haut = 50_000_000;
  for (let i = 0; i < 40; i++) {
    const m = (bas + haut) / 2;
    if (dureeBlanchiment(m, bonus, correction) <= ms) bas = m;
    else haut = m;
  }
  return Math.floor(bas / 1000) * 1000;
}

/** Heures de jeu réelles avant le raid, selon le temps joué par jour. */
export function heuresDeJeu(raidAt, maintenant, heuresParJour) {
  if (!raidAt) return null;
  const reste = Math.max(0, raidAt - maintenant);
  if (reste === 0) return 0;
  const jours = reste / JOUR;
  return Math.min(reste / HEURE, Math.max(jours * heuresParJour, Math.min(reste / HEURE, heuresParJour * Math.min(1, jours * 2))));
}

/** Heure du raid à partir de la durée de vie affichée dans le menu du jeu. */
export function raidDepuisAge({ jours = 0, heures = 0, minutes = 0 }, maintenant) {
  const age = jours * JOUR + heures * HEURE + minutes * 60_000;
  return maintenant + borner(SERVEUR.duree - age, 0, SERVEUR.duree);
}

/** Prochaine ouverture de serveur, en heure locale du joueur (timestamp). */
export function prochaineOuverture(heureUTC, maintenant) {
  const d = new Date(maintenant);
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), heureUTC);
  return t > maintenant ? t : t + JOUR;
}
