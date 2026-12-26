// Suivi automatique : traduit ce que disent l'écran et le journal du jeu en actions sur la partie.
// Le journal dit quand, l'écran dit où et combien. L'un ou l'autre peut manquer.
// Rien n'est lu ici : des faits entrent avec leur heure, des actions sortent.
import { classerCible } from './journal.js';
import { NOMS_MACHINES } from './etat.js';
import { court } from './format.js';
import { HORS_LIEU, INDICES } from '../donnees/journal.js';
import { CIBLES } from '../donnees/cibles.js';
import { MINUTE, VILLE } from '../donnees/regles.js';

/** Ce que le suivi retient entre deux faits. Rien n'est enregistré : on repart de zéro à chaque lancement. */
export const creerMemoire = () => ({
  lieu: null, // 'ville', 'ailleurs', ou null tant qu'on ne sait pas
  depuis: 0, // premier indice de ce lieu
  dit: null, // dernier lieu transmis à la partie
  indice: null, // ce qui pourrait faire changer d'avis
  zoneVue: -Infinity, // dernière fois que la mini-carte a été lue
  dehors: false, // le journal dit qu'on n'est dans aucun lieu : menu, carte du monde
  arrivee: null, // dernière entrée dans un lieu, d'après le journal
  visite: null, // la visite en ville qui vient de finir
  offre: null, // objets posés chez l'acheteur
  sac: null, // sac ouvert en ce moment
  sur: null, // dernier sac dont la lecture est acquise
  doute: null, // baisse à revoir à la prochaine ouverture
  bureau: null,
  acheteur: -Infinity,
  distributeur: -Infinity,
  fouilles: 0, // rangements ouverts depuis la dernière sortie de voiture
  cible: null, // dernière cible utilisée
  inconnue: null, // dernière cible que je ne sais pas classer
  jeu: null, // dernière fois que le jeu a donné signe de vie
});

// --- Où est-on ? ---

/** Deux indices qui vont dans le même sens, à moins de 2 min l'un de l'autre, font changer d'avis. */
function indiquer(m, ou, poids, t) {
  if (m.lieu === ou) { m.indice = null; return; }
  const deja = m.indice?.ou === ou && t - m.indice.vu < 2 * MINUTE ? m.indice : { ou, poids: 0, depuis: t };
  m.indice = { ...deja, poids: deja.poids + poids, vu: t };
  if (m.indice.poids < 2) return;
  m.lieu = ou;
  m.depuis = m.indice.depuis;
  m.indice = null;
}

/** On n'agit que lorsque le lieu change : si le joueur corrige à la main entre-temps, il garde raison. */
function direLeLieu(m, etat, t) {
  if (m.lieu === m.dit) return [];
  // Une visite dure 40 min : un indice plus vieux que ça ne prouve plus rien, on en attend un autre.
  if (m.lieu === 'ville' && t - m.depuis > VILLE.duree) {
    m.lieu = null;
    m.dit = null;
    return [];
  }
  m.dit = m.lieu;
  if (m.lieu !== 'ville') {
    if (!etat.ville.debut) return [];
    m.visite = { debut: etat.ville.debut, fin: t };
    m.fouilles = 0;
    return [{ type: 'ville/sortir' }];
  }
  if (etat.ville.debut) return [];
  // Un détour par la carte du monde ne remet pas le compte à rebours du jeu à zéro.
  if (m.visite && m.depuis - m.visite.fin < 3 * MINUTE) return [{ type: 'ville/entrer', debut: m.visite.debut }];
  const vuArriver = m.arrivee !== null && m.arrivee <= m.depuis && m.depuis - m.arrivee < 5 * MINUTE;
  return [{ type: 'ville/entrer', debut: vuArriver ? m.arrivee : m.depuis }];
}

// --- Le journal ---

/**
 * Un message du journal, déjà traduit par comprendre(). passe : il date d'avant le lancement de l'application,
 * il sert à savoir où l'on en est, pas à rejouer ce qui a déjà eu lieu.
 */
export function surJournal(m, ev, t, etat, passe = false) {
  m.jeu = Math.max(m.jeu ?? 0, t);
  if (ev.type === 'reseau' || ev.type === 'present') {
    const dehors = ev.type === 'reseau' && HORS_LIEU.has(ev.etape);
    if (m.dehors && !dehors) m.arrivee = t;
    m.dehors = dehors;
    return [];
  }
  if (ev.type === 'lieu') {
    // Ce que la mini-carte a montré depuis compte plus qu'un vieux message.
    if (ev.ou && !(passe && t < m.zoneVue)) indiquer(m, ev.ou, 2, t);
    return passe ? [] : direLeLieu(m, etat, t);
  }
  const enVille = Boolean(etat.ville.debut);
  if (ev.type === 'etat') {
    const fini = !passe && enVille && etat.reglages.suivi.circuit && ev.vers === 'invehicle' && m.fouilles >= 4;
    if (ev.vers === 'invehicle' || ev.de === 'invehicle') m.fouilles = 0;
    return fini ? [{ type: 'circuit/fini' }] : [];
  }
  if (ev.type !== 'cible') return [];

  // Garder la touche enfoncée répète la ligne : une seule utilisation.
  const repete = m.cible?.nom === ev.nom && t - m.cible.t < 3000;
  m.cible = { nom: ev.nom, t };
  if (repete) return [];
  const { sorte, genre } = classerCible(ev.nom, ev.fournisseur, etat.reglages.suivi.machines);
  // La mini-carte est plus sûre que ces indices : ils ne servent que si on ne l'a pas vue récemment.
  if (INDICES[sorte] && t - m.zoneVue > 90_000) indiquer(m, ...INDICES[sorte], t);
  if (passe) return [];
  const actions = direLeLieu(m, etat, t);
  if (sorte === 'fouille' || sorte === 'alarme') m.fouilles++;
  else if (sorte === 'machine') actions.push({ type: 'suivi/machine', genre });
  else if (sorte === 'distributeur') m.distributeur = t;
  else if (sorte === 'acheteur' || sorte === 'encaisser') m.acheteur = t;
  else if (sorte === 'autre') m.inconnue = { nom: ev.nom, t };
  if (sorte === 'encaisser' && m.offre && t - m.offre.quand < 5 * MINUTE) {
    // On ramasse l'argent : la vente est conclue, même si l'écran n'a pas montré la fin.
    actions.push({ type: 'suivi/vente', total: m.offre.total });
    m.offre = null;
  }
  return actions;
}

// --- L'écran ---

function suivreVente(m, lu, t) {
  if (lu.fenetre !== 'vente') return [];
  if (lu.total > 0) {
    m.offre = { total: lu.total, cout: lu.cout, sac: lu.sac, quand: t, vide: 0 };
    return [];
  }
  const o = m.offre;
  if (!o || t - o.quand > 2 * MINUTE || lu.sac === null || o.sac === null) return [];
  // L'offre s'est vidée. Repris, les objets pèsent de nouveau dans le sac. Vendus, ils ont disparu.
  if (lu.sac - o.sac >= o.cout / 2) { m.offre = null; return []; }
  if (++o.vide < 2) return [];
  m.offre = null;
  return [{ type: 'suivi/vente', total: o.total }];
}

/** Billets du sac, une fois que deux lectures de suite sont d'accord. null : rien de sûr. */
function billetsSurs(m, lu, t, porte) {
  if (lu.sac === null || !Number.isFinite(lu.billets)) return null;
  const s = m.sac;
  // Une bulle d'aide peut cacher des billets, jamais en ajouter : à total égal, la plus grande somme est la bonne.
  if (s && s.total === lu.sac) m.sac = { ...s, billets: Math.max(s.billets, lu.billets), n: s.n + 1 };
  else m.sac = { total: lu.sac, billets: lu.billets, n: 1, ouverture: s?.ouverture ?? t };
  const { billets, n, ouverture } = m.sac;
  if (n < 2) return null;
  if (porte !== null && billets < porte) {
    // Une vraie baisse fait aussi baisser le total du sac. Sinon, on attend de la revoir à une autre ouverture.
    const total = m.sur && m.sur.total - lu.sac >= 0.98 * (porte - billets);
    const revue = m.doute?.billets === billets && m.doute.ouverture !== ouverture;
    if (!total && !revue) {
      if (m.doute?.billets !== billets) m.doute = { billets, ouverture };
      return null;
    }
  }
  m.sur = { total: lu.sac, billets };
  m.doute = null;
  return billets;
}

function suivreBureau(m, lu, billets) {
  const cle = `${lu.onglet} ${lu.sale} ${lu.propre} ${lu.banque} ${lu.actif} ${lu.sac}`;
  m.bureau = { cle, n: m.bureau?.cle === cle ? m.bureau.n + 1 : 1, dit: m.bureau?.dit };
  const tout = `${cle} ${billets}`;
  if (m.bureau.n < 2 || billets === null || m.bureau.dit === tout) return [];
  m.bureau.dit = tout;
  return [{ type: 'suivi/bureau', sale: lu.sale, propre: lu.propre, banque: lu.banque, actif: lu.actif, billets }];
}

/** Une image de l'écran du jeu, déjà lue par lireEcran(). billets : somme des liasses du sac, quand il est ouvert. */
export function surEcran(m, lu, t, etat) {
  if (lu.zone) {
    m.zoneVue = t;
    indiquer(m, lu.zone === 'ville' ? 'ville' : 'ailleurs', 1, t);
  }
  // Un bureau de blanchiment n'existe que dans une base.
  if (lu.fenetre === 'bureau') indiquer(m, 'ailleurs', 2, t);
  const actions = direLeLieu(m, etat, t);
  if (lu.fenetre !== 'bureau') m.bureau = null;
  if (!lu.fenetre) { m.sac = null; return actions; }

  actions.push(...suivreVente(m, lu, t));
  const { porte } = etat.suivi;
  const billets = billetsSurs(m, lu, t, porte);
  if (lu.fenetre === 'bureau') return [...actions, ...suivreBureau(m, lu, billets)];
  if (billets === null || (billets === porte && !etat.suivi.retour)) return actions;
  const offre = m.offre && t - m.offre.quand < 5 * MINUTE && billets - (porte ?? 0) >= m.offre.total / 2;
  const vente = Boolean(offre) || t - m.acheteur < 3 * MINUTE;
  if (offre) m.offre = null;
  actions.push({ type: 'suivi/billets', billets, vente, retrait: t - m.distributeur < 2 * MINUTE });
  return actions;
}

// --- Le temps qui passe ---

/** jeuOuvert : la fenêtre du jeu existe. Sans signe de vie pendant 10 min, la visite et la session sont finies. */
export function surTemps(m, t, etat, jeuOuvert = false) {
  if (jeuOuvert) m.jeu = t;
  if (m.jeu === null || t - m.jeu < 10 * MINUTE) return direLeLieu(m, etat, t);
  const fin = m.jeu;
  Object.assign(m, creerMemoire());
  const actions = etat.ville.debut ? [{ type: 'ville/sortir' }] : [];
  if (etat.session.debut && !etat.session.fin) actions.push({ type: 'session/terminer', fin });
  return actions;
}

// --- Le dire au joueur ---

const NOM_CIBLE = new Map(CIBLES.map((c) => [c.id, c.nom]));

/**
 * Une phrase courte sur ce que le suivi vient de changer, ou null si rien ne se voit.
 * sorte : deux phrases de la même sorte à la suite n'en font qu'une dans l'historique.
 */
export function raconter(avant, apres, { type }) {
  if (avant === apres) return null;
  if (type === 'ville/entrer') return { sorte: 'ville', texte: 'Entrée en ville' };
  if (type === 'ville/sortir') return { sorte: 'ville', texte: 'Sortie de la ville' };
  if (type === 'session/terminer') return { sorte: 'session', texte: 'Jeu fermé : session terminée' };
  if (type === 'circuit/fini') {
    const { etapes, index } = avant.circuit;
    return { sorte: 'circuit', texte: `Braquage compté : ${NOM_CIBLE.get(etapes[index])}` };
  }
  if (type === 'suivi/machine') {
    const neuf = apres.minuteurs.at(-1);
    return neuf && neuf !== avant.minuteurs.at(-1) ? { sorte: `machine ${neuf.nom}`, texte: `Minuteur lancé : ${neuf.nom}` } : null;
  }
  const gain = apres.session.gains.find((g) => !avant.session.gains.includes(g));
  if (gain && type !== 'suivi/bureau') {
    if (gain.methode === 'billets') return { sorte: 'billets', texte: `Billets ramassés : ${court(gain.montant)}` };
    return { sorte: `vente ${gain.id}`, texte: `Vente comptée : ${court(gain.montant)}` };
  }
  if (type === 'suivi/bureau') {
    const { sale, propre, banque } = apres.suivi.bureau;
    return { sorte: 'bureau', texte: `Bureau lu : ${court(sale + propre)} dessus, ${court(banque)} en banque` };
  }
  const retire = avant.argent.banque - apres.argent.banque;
  if (retire > 0) return { sorte: 'retrait', texte: `Retrait : ${court(retire)}` };
  const ecart = apres.argent.liquide - avant.argent.liquide;
  if (ecart < 0) return { sorte: 'baisse', texte: `${court(-ecart)} de moins sur toi` };
  return ecart > 0 ? { sorte: 'hausse', texte: `${court(ecart)} de plus sur toi` } : null;
}

/** La cible inconnue que le joueur vient d'utiliser, s'il lance un minuteur juste après : c'est sans doute la machine. */
export function machineAApprendre(m, genre, t, etat) {
  if (!m.inconnue || !NOMS_MACHINES[genre] || t - m.inconnue.t > 2 * MINUTE) return null;
  return Object.hasOwn(etat.reglages.suivi.machines, m.inconnue.nom) ? null : { nom: m.inconnue.nom, genre };
}
