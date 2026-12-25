// L'état de l'application et les actions qui le modifient. Aucune horloge ni fichier ici :
// l'heure arrive en paramètre, ce qui rend tout vérifiable.
import { ACHATS, METHODES, HYPOTHESES } from '../donnees/achats.js';
import { CIBLES, BOUCLES } from '../donnees/cibles.js';
import { COLLECTIONS, TABLES } from '../donnees/collections.js';
import { OBJETS } from '../donnees/objets.js';
import { MODES, PEINE, REAPPARITION, SERVEUR, MINUTE, HEURE } from '../donnees/regles.js';
import { anneesPour, bonusCentre, borner, dureeBlanchiment, prix, raidDepuisAge } from './calculs.js';
import { bonusCompteuses, coutSuivant, district, enBlanchiment, fortune } from './plan.js';

const VERSION = 1;

const ACHAT = new Map(ACHATS.map((a) => [a.id, a]));
const CIBLE = new Map(CIBLES.map((c) => [c.id, c]));
const OBJET = new Map(OBJETS.map((o) => [o[0], o]));
const COLLECTION = new Map(COLLECTIONS.map((c) => [c.id, c]));
const METHODE = new Set(METHODES.map((m) => m.id));

const TYPES_MINUTEUR = ['recolte', 'contrebande', 'cargaison', 'congelateur', 'blanchiment', 'cible', 'perso'];
export const COINS = ['haut-gauche', 'haut-droite', 'bas-gauche', 'bas-droite'];
export const RACCOURCIS = {
  affichage: { touche: 'F6', nom: 'Afficher ou masquer l’overlay' },
  braquage: { touche: 'F7', nom: 'Braquage fini, passer au suivant' },
  panneau: { touche: 'F8', nom: 'Ouvrir ou fermer le panneau' },
  ville: { touche: 'F9', nom: 'Entrée ou sortie de la ville' },
  butin: { touche: 'F10', nom: 'Chercher un objet' },
};

const reglagesInitiaux = () => ({
  raccourcis: Object.fromEntries(Object.entries(RACCOURCIS).map(([k, v]) => [k, v.touche])),
  coin: 'haut-droite',
  dx: 16,
  dy: 16,
  ecran: null,
  taille: 1,
  opacite: 0.92,
  modules: { peine: true, action: true, ville: true, minuteurs: true },
  son: true,
  volume: 0.5,
  fenetreNormale: false,
  accelerationMaterielle: false,
  hypotheses: {},
});

const sessionVide = () => ({ debut: null, fin: null, gains: [] });

export const etatInitial = () => ({
  version: VERSION,
  pret: false,
  compteur: 1,
  vuA: null,
  profil: { mode: 'solo-mixte', notoriete: 5, anneesTotales: 0, heuresParJour: 3, dette: false },
  serveur: { raidAt: null },
  argent: { liquide: 0, banque: 0, autres: 0 },
  possede: {},
  ignores: [],
  plants: { P: 0, E: 0, L: 0 },
  minuteurs: [],
  ville: { debut: null },
  circuit: { boucle: 'centre-libre', etapes: [...BOUCLES.find((b) => b.id === 'centre-libre').etapes], index: 0 },
  sac: [],
  collections: {},
  blanchiment: { correction: 1 },
  session: sessionVide(),
  sessions: [],
  serveurs: [],
  reglages: reglagesInitiaux(),
});

// --- Contrôle des valeurs venues d'un fichier ou de l'interface ---

const ARGENT_MAX = 1e10;
const nombre = (v, min, max, defaut) => (typeof v === 'number' && Number.isFinite(v) ? borner(v, min, max) : defaut);
const entier = (v, min, max, defaut) => Math.round(nombre(v, min, max, defaut));
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const liste = (v) => (Array.isArray(v) ? v : []);
const instant = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 8.64e15 ? v : null);
const texteCourt = (v, max = 40) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

const MODIFICATEURS = new Set(['Control', 'Alt', 'Shift', 'Super']);
/** Accepte « F8 », « Control+Shift+K »… et refuse le reste. */
export function raccourciValide(v) {
  if (typeof v !== 'string') return false;
  const parts = v.split('+');
  const touche = parts.pop();
  if (parts.some((p) => !MODIFICATEURS.has(p)) || new Set(parts).size !== parts.length) return false;
  if (/^F([1-9]|1\d|2[0-4])$/.test(touche)) return true;
  const seule = /^(Insert|Home|End|PageUp|PageDown|num[0-9]|numadd|numsub|nummult|numdiv|numdec)$/.test(touche);
  if (seule) return true;
  return /^[A-Z0-9]$/.test(touche) && parts.length > 0 && !(parts.length === 1 && parts[0] === 'Shift');
}

function assainirReglages(brut) {
  const b = objet(brut);
  const d = reglagesInitiaux();
  const r = { ...d };
  for (const k of Object.keys(RACCOURCIS)) {
    const v = objet(b.raccourcis)[k];
    if (v === null || raccourciValide(v)) r.raccourcis[k] = v;
  }
  if (COINS.includes(b.coin)) r.coin = b.coin;
  r.dx = entier(b.dx, 0, 10_000, d.dx);
  r.dy = entier(b.dy, 0, 10_000, d.dy);
  r.ecran = typeof b.ecran === 'number' && Number.isFinite(b.ecran) ? b.ecran : null;
  r.taille = Math.round(nombre(b.taille, 0.8, 1.6, d.taille) * 100) / 100;
  r.opacite = Math.round(nombre(b.opacite, 0.4, 1, d.opacite) * 100) / 100;
  for (const k of Object.keys(d.modules)) if (typeof objet(b.modules)[k] === 'boolean') r.modules[k] = b.modules[k];
  for (const k of ['son', 'fenetreNormale', 'accelerationMaterielle']) if (typeof b[k] === 'boolean') r[k] = b[k];
  r.volume = Math.round(nombre(b.volume, 0, 1, d.volume) * 100) / 100;
  for (const k of Object.keys(HYPOTHESES)) {
    const v = objet(b.hypotheses)[k];
    if (typeof v === 'number' && Number.isFinite(v)) r.hypotheses[k] = borner(v, 0, k === 'presence' ? 1 : 10_000_000);
  }
  return r;
}

const assainirMinuteur = (m) => {
  const b = objet(m);
  const debut = instant(b.debut);
  const fin = instant(b.fin);
  if (!TYPES_MINUTEUR.includes(b.type) || !debut || !fin || fin < debut || fin - debut > 60 * 24 * HEURE) return null;
  if (b.type === 'cible' && !CIBLE.has(b.cible)) return null;
  const r = { id: entier(b.id, 1, 1e9, 0), type: b.type, nom: texteCourt(b.nom) || 'Minuteur', debut, fin, sonne: b.sonne === true };
  if (b.type === 'cible') r.cible = b.cible;
  if (b.type === 'blanchiment') r.somme = entier(b.somme, 0, ARGENT_MAX, 0);
  return r.id ? r : null;
};

const assainirGain = (g) => {
  const b = objet(g);
  const quand = instant(b.quand);
  if (!quand || !METHODE.has(b.methode) || typeof b.montant !== 'number' || !Number.isFinite(b.montant)) return null;
  return { id: entier(b.id, 1, 1e9, 1), montant: entier(b.montant, 0, ARGENT_MAX, 0), methode: b.methode, quand };
};

/** Reconstruit un état sûr à partir de n'importe quoi : tout ce qui est inconnu ou absurde est ignoré. */
export function assainir(brut) {
  const b = objet(brut);
  const e = etatInitial();
  e.pret = b.pret === true;
  e.compteur = entier(b.compteur, 1, 1e9, 1);
  e.vuA = instant(b.vuA);

  const p = objet(b.profil);
  if (Object.hasOwn(MODES, p.mode)) e.profil.mode = p.mode;
  e.profil.notoriete = entier(p.notoriete, 1, 5, MODES[e.profil.mode].notoriete);
  e.profil.anneesTotales = entier(p.anneesTotales, 0, 100_000, 0);
  e.profil.heuresParJour = nombre(p.heuresParJour, 0.5, 24, 3);
  e.profil.dette = p.dette === true;

  e.serveur.raidAt = instant(objet(b.serveur).raidAt);
  for (const k of ['liquide', 'banque', 'autres']) e.argent[k] = entier(objet(b.argent)[k], 0, ARGENT_MAX, 0);
  for (const a of ACHATS) {
    const n = entier(objet(b.possede)[a.id], 0, a.max || 1, 0);
    if (n) e.possede[a.id] = n;
  }
  e.ignores = [...new Set(liste(b.ignores).filter((id) => ACHAT.has(id)))];
  for (const k of ['P', 'E', 'L']) e.plants[k] = entier(objet(b.plants)[k], 0, 99, 0);
  e.minuteurs = liste(b.minuteurs).map(assainirMinuteur).filter(Boolean).slice(0, 60);
  e.ville.debut = instant(objet(b.ville).debut);

  const c = objet(b.circuit);
  const etapes = liste(c.etapes).filter((id) => CIBLE.has(id)).slice(0, 28);
  if (etapes.length) {
    e.circuit.etapes = [...new Set(etapes)];
    e.circuit.boucle = BOUCLES.some((x) => x.id === c.boucle) ? c.boucle : null;
    e.circuit.index = entier(c.index, 0, e.circuit.etapes.length - 1, 0);
  }

  for (const s of liste(b.sac).slice(0, 200)) {
    const o = objet(s);
    if (OBJET.has(o.id) && !e.sac.some((x) => x.id === o.id)) e.sac.push({ id: o.id, n: entier(o.n, 1, 999, 1) });
  }
  for (const [id, compte] of Object.entries(objet(b.collections))) {
    const col = COLLECTION.get(id);
    if (!col) continue;
    const n = col.pieces.map((piece, i) => entier(liste(compte)[i], 0, piece[1], 0));
    if (n.some(Boolean)) e.collections[id] = n;
  }
  e.blanchiment.correction = nombre(objet(b.blanchiment).correction, 0.05, 20, 1);

  const s = objet(b.session);
  e.session = { debut: instant(s.debut), fin: instant(s.fin), gains: liste(s.gains).map(assainirGain).filter(Boolean).slice(-500) };
  if (!e.session.debut) e.session = sessionVide();
  e.sessions = liste(b.sessions).map((x) => {
    const y = objet(x);
    const debut = instant(y.debut);
    const fin = instant(y.fin);
    if (!debut || !fin || fin < debut) return null;
    const parMethode = {};
    for (const [k, v] of Object.entries(objet(y.parMethode))) if (METHODE.has(k)) parMethode[k] = entier(v, 0, ARGENT_MAX, 0);
    return { debut, fin, total: entier(y.total, 0, ARGENT_MAX, 0), parMethode };
  }).filter(Boolean).slice(0, 50);
  e.serveurs = liste(b.serveurs).map((x) => {
    const y = objet(x);
    const fin = instant(y.fin);
    return fin ? { fin, ans: entier(y.ans, 0, 100, 0), total: entier(y.total, 0, ARGENT_MAX, 0) } : null;
  }).filter(Boolean).slice(0, 100);
  e.reglages = assainirReglages(b.reglages);

  // Les identifiants doivent rester uniques après une reprise.
  const max = Math.max(0, ...e.minuteurs.map((m) => m.id), ...e.session.gains.map((g) => g.id));
  e.compteur = Math.max(e.compteur, max + 1);
  return e;
}

/** Au démarrage : ferme ce qui est resté ouvert pendant que l'application était arrêtée. */
export function reprendre(etat, maintenant) {
  const e = { ...etat, vuA: maintenant };
  const absence = etat.vuA ? maintenant - etat.vuA : Infinity;
  if (etat.session.debut && !etat.session.fin && absence > 30 * MINUTE) {
    e.session = { ...etat.session, fin: Math.max(etat.session.debut, etat.vuA || etat.session.debut) };
  }
  if (etat.ville.debut && maintenant - etat.ville.debut > 50 * MINUTE) e.ville = { debut: null };
  e.minuteurs = etat.minuteurs.filter((m) => m.type !== 'cible' || m.fin > maintenant - HEURE);
  return e;
}

// --- Actions ---

export function valeurSac(etat, acheteur = null, centre = false) {
  const bonus = centre && acheteur === 'r' ? 1 + bonusCentre(district(etat.possede)) : 1;
  let total = 0;
  let cases = 0;
  let quantite = 0;
  for (const { id, n } of etat.sac) {
    const o = OBJET.get(id);
    if (acheteur && o[6] !== acheteur) continue;
    total += Math.round(prix(o[4], o[6], etat.profil.notoriete) * bonus) * n;
    cases += o[5] * n;
    quantite += n;
  }
  return { total, cases, quantite };
}

const sessionActive = (e) => Boolean(e.session.debut && !e.session.fin);

function archiver(e) {
  if (!e.session.debut) return e.sessions;
  const parMethode = {};
  let total = 0;
  for (const g of e.session.gains) {
    parMethode[g.methode] = (parMethode[g.methode] || 0) + g.montant;
    total += g.montant;
  }
  if (!total || !e.session.fin) return e.sessions;
  return [{ debut: e.session.debut, fin: e.session.fin, total, parMethode }, ...e.sessions].slice(0, 50);
}

function demarrerSession(e, debut) {
  if (sessionActive(e)) return e;
  return { ...e, sessions: archiver(e), session: { debut, fin: null, gains: [] } };
}

function ajouterGain(e, montant, methode, maintenant) {
  const avec = demarrerSession(e, e.ville.debut || maintenant);
  const gain = { id: avec.compteur, montant, methode, quand: maintenant };
  return {
    ...avec,
    compteur: avec.compteur + 1,
    session: { ...avec.session, gains: [...avec.session.gains, gain].slice(-500) },
    argent: { ...avec.argent, liquide: avec.argent.liquide + montant },
  };
}

function payer(argent, cout) {
  const duLiquide = Math.min(argent.liquide, cout);
  const reste = cout - duLiquide;
  return { ...argent, liquide: argent.liquide - duLiquide, banque: Math.max(0, argent.banque - reste) };
}

function ajouterMinuteur(e, m) {
  return { ...e, compteur: e.compteur + 1, minuteurs: [...e.minuteurs, { id: e.compteur, sonne: false, ...m }].slice(-60) };
}

const ACTIONS = {
  'demarrage/fini': (e) => ({ ...e, pret: true }),

  'profil/maj'(e, a) {
    const v = objet(a.valeurs);
    const p = { ...e.profil };
    if (Object.hasOwn(MODES, v.mode) && v.mode !== p.mode) {
      p.mode = v.mode;
      p.notoriete = MODES[v.mode].notoriete;
    }
    p.notoriete = entier(v.notoriete, 1, 5, p.notoriete);
    p.anneesTotales = entier(v.anneesTotales, 0, 100_000, p.anneesTotales);
    p.heuresParJour = nombre(v.heuresParJour, 0.5, 24, p.heuresParJour);
    if (typeof v.dette === 'boolean') p.dette = v.dette;
    return { ...e, profil: p };
  },

  'serveur/age'(e, a, t) {
    const jours = nombre(a.jours, 0, 7, 0);
    const heures = nombre(a.heures, 0, 23, 0);
    const minutes = nombre(a.minutes, 0, 59, 0);
    return { ...e, serveur: { raidAt: raidDepuisAge({ jours, heures, minutes }, t) } };
  },
  'serveur/oublier': (e) => ({ ...e, serveur: { raidAt: null } }),

  'serveur/nouveau'(e, a, t) {
    const total = fortune(e).total;
    const ans = a.compter === false ? 0 : anneesPour(total, e.profil.dette).total;
    const neuf = etatInitial();
    const fini = sessionActive(e) ? { ...e, session: { ...e.session, fin: t } } : e;
    return {
      ...neuf,
      pret: true,
      compteur: e.compteur,
      vuA: t,
      profil: { ...e.profil, anneesTotales: e.profil.anneesTotales + ans, dette: false },
      serveur: { raidAt: a.neuf ? t + SERVEUR.duree : null },
      blanchiment: e.blanchiment,
      circuit: e.circuit,
      sessions: archiver(fini),
      serveurs: a.compter === false ? e.serveurs : [{ fin: t, ans, total }, ...e.serveurs].slice(0, 100),
      reglages: e.reglages,
    };
  },

  'argent/maj'(e, a) {
    const v = objet(a.valeurs);
    const argent = { ...e.argent };
    for (const k of ['liquide', 'banque', 'autres']) argent[k] = entier(v[k], 0, ARGENT_MAX, argent[k]);
    return { ...e, argent };
  },

  'gain/ajouter'(e, a, t) {
    const montant = entier(a.montant, 0, ARGENT_MAX, 0);
    if (!montant || !METHODE.has(a.methode)) return e;
    return ajouterGain(e, montant, a.methode, t);
  },
  'gain/retirer'(e, a) {
    const g = e.session.gains.find((x) => x.id === a.id);
    if (!g) return e;
    return {
      ...e,
      session: { ...e.session, gains: e.session.gains.filter((x) => x !== g) },
      argent: { ...e.argent, liquide: Math.max(0, e.argent.liquide - g.montant) },
    };
  },
  'session/commencer': (e, a, t) => demarrerSession(e, t),
  'session/terminer': (e, a, t) => (sessionActive(e) ? { ...e, session: { ...e.session, fin: t } } : e),

  'achat/ajouter'(e, a) {
    const achat = ACHAT.get(a.id);
    if (!achat) return e;
    const n = e.possede[a.id] || 0;
    if (n >= (achat.max || 1)) return e;
    const argent = a.payer ? payer(e.argent, coutSuivant(a.id, e.possede)) : e.argent;
    return { ...e, argent, possede: { ...e.possede, [a.id]: n + 1 } };
  },
  'achat/retirer'(e, a) {
    const n = e.possede[a.id] || 0;
    if (!n) return e;
    const possede = { ...e.possede, [a.id]: n - 1 };
    if (n === 1) delete possede[a.id];
    return { ...e, possede };
  },

  /** Écarte un achat des conseils, ou l'y remet. */
  'achat/ignorer'(e, a) {
    if (!ACHAT.has(a.id)) return e;
    return { ...e, ignores: e.ignores.includes(a.id) ? e.ignores.filter((x) => x !== a.id) : [...e.ignores, a.id] };
  },

  'plants/maj'(e, a) {
    if (!['P', 'E', 'L'].includes(a.rarete)) return e;
    return { ...e, plants: { ...e.plants, [a.rarete]: entier(a.n, 0, 99, e.plants[a.rarete]) } };
  },

  'minuteur/lancer'(e, a, t) {
    const type = a.genre;
    const duree = nombre(a.duree, 0, 30 * 24 * HEURE, 0);
    if (!TYPES_MINUTEUR.includes(type) || type === 'cible' || type === 'blanchiment' || duree < 1000) return e;
    const noms = { recolte: 'Récolte', contrebande: 'Contrebande', cargaison: 'Cargaison', congelateur: 'Congélateur' };
    return ajouterMinuteur(e, { type, nom: texteCourt(a.nom) || noms[type] || 'Minuteur', debut: t, fin: t + duree });
  },
  'minuteur/retirer': (e, a) => ({ ...e, minuteurs: e.minuteurs.filter((m) => m.id !== a.id) }),
  'minuteur/sonne': (e, a) => ({ ...e, minuteurs: e.minuteurs.map((m) => (m.id === a.id ? { ...m, sonne: true } : m)) }),
  'minuteur/ajuster'(e, a, t) {
    const delta = nombre(a.delta, -24 * HEURE, 24 * HEURE, 0);
    return {
      ...e,
      minuteurs: e.minuteurs.map((m) => {
        if (m.id !== a.id) return m;
        const fin = Math.max(m.debut, m.fin + delta);
        return { ...m, fin, sonne: fin <= t ? m.sonne : false };
      }),
    };
  },
  /** « C'est fait » : relance ce qui tourne en boucle, encaisse le blanchiment, retire le reste. */
  'minuteur/valider'(e, a, t) {
    const m = e.minuteurs.find((x) => x.id === a.id);
    if (!m) return e;
    const autres = e.minuteurs.filter((x) => x !== m);
    if (m.type === 'blanchiment') {
      const somme = Math.min(m.somme, e.argent.liquide);
      return { ...e, minuteurs: autres, argent: { ...e.argent, liquide: e.argent.liquide - somme, banque: e.argent.banque + somme } };
    }
    if (a.relancer) {
      const duree = m.fin - m.debut;
      return { ...e, minuteurs: e.minuteurs.map((x) => (x === m ? { ...m, debut: t, fin: t + duree, sonne: false } : x)) };
    }
    return { ...e, minuteurs: autres };
  },

  'blanchir/lancer'(e, a, t) {
    const somme = Math.min(entier(a.somme, 0, ARGENT_MAX, 0), e.argent.liquide - enBlanchiment(e));
    if (somme < 1) return e;
    const duree = dureeBlanchiment(somme, bonusCompteuses(e.possede), e.blanchiment.correction);
    return ajouterMinuteur(e, { type: 'blanchiment', nom: 'Blanchiment', somme, debut: t, fin: t + duree });
  },
  /** Le joueur donne la durée affichée par le jeu : on corrige nos calculs en conséquence. */
  'blanchir/calibrer'(e, a) {
    const somme = entier(a.somme, 1, ARGENT_MAX, 0);
    const reel = nombre(a.duree, 0, 60 * 24 * HEURE, 0);
    if (!somme || reel < MINUTE) return { ...e, blanchiment: { correction: 1 } };
    const calcule = dureeBlanchiment(somme, bonusCompteuses(e.possede), 1);
    return { ...e, blanchiment: { correction: borner(reel / calcule, 0.05, 20) } };
  },

  'ville/entrer': (e, a, t) => ({ ...demarrerSession(e, t), ville: { debut: t } }),
  'ville/sortir': (e) => ({ ...e, ville: { debut: null } }),
  'ville/basculer': (e, a, t) => (e.ville.debut ? ACTIONS['ville/sortir'](e) : ACTIONS['ville/entrer'](e, a, t)),
  'ville/ajuster'(e, a, t) {
    if (!e.ville.debut) return e;
    return { ...e, ville: { debut: Math.min(t, e.ville.debut + nombre(a.delta, -HEURE, HEURE, 0)) } };
  },

  'circuit/choisir'(e, a) {
    const b = BOUCLES.find((x) => x.id === a.boucle);
    return b ? { ...e, circuit: { boucle: b.id, etapes: [...b.etapes], index: 0 } } : e;
  },
  'circuit/basculer'(e, a) {
    if (!CIBLE.has(a.cible)) return e;
    const { etapes, index } = e.circuit;
    const i = etapes.indexOf(a.cible);
    if (i === -1) return { ...e, circuit: { boucle: null, etapes: [...etapes, a.cible], index } };
    if (etapes.length === 1) return e;
    const reste = etapes.filter((x) => x !== a.cible);
    return { ...e, circuit: { boucle: null, etapes: reste, index: borner(i < index ? index - 1 : index, 0, reste.length - 1) } };
  },
  'circuit/aller': (e, a) => ({ ...e, circuit: { ...e.circuit, index: entier(a.index, 0, e.circuit.etapes.length - 1, e.circuit.index) } }),
  /** Braquage fini : le bâtiment commence à se remplir, on passe au suivant. */
  'circuit/fini'(e, a, t) {
    const id = CIBLE.has(a.cible) ? a.cible : e.circuit.etapes[e.circuit.index];
    const c = CIBLE.get(id);
    if (!c) return e;
    const duree = c.banque ? REAPPARITION.banque : REAPPARITION.normal;
    const sans = { ...e, minuteurs: e.minuteurs.filter((m) => m.cible !== id) };
    const avec = ajouterMinuteur(sans, { type: 'cible', cible: id, nom: c.nom, debut: t, fin: t + duree });
    const i = e.circuit.etapes.indexOf(id);
    const index = i === -1 ? e.circuit.index : (i + 1) % e.circuit.etapes.length;
    return { ...avec, circuit: { ...e.circuit, index } };
  },

  'sac/ajouter'(e, a) {
    if (!OBJET.has(a.id)) return e;
    const n = entier(a.n ?? 1, -999, 999, 1);
    const actuel = e.sac.find((x) => x.id === a.id)?.n || 0;
    const nouveau = borner(actuel + n, 0, 999);
    const sac = e.sac.filter((x) => x.id !== a.id || nouveau > 0).map((x) => (x.id === a.id ? { ...x, n: nouveau } : x));
    if (!actuel && nouveau) sac.push({ id: a.id, n: nouveau });
    return { ...e, sac: sac.slice(-200) };
  },
  'sac/vider': (e) => ({ ...e, sac: [] }),
  /** Vend tout ce que cet acheteur prend. centre : au receleur du centre de vente, un peu plus cher. */
  'sac/vendre'(e, a, t) {
    if (a.acheteur !== 'r' && a.acheteur !== 'c') return e;
    const { total } = valeurSac(e, a.acheteur, a.centre === true);
    if (!total) return e;
    const vendu = ajouterGain(e, total, a.acheteur === 'c' ? 'cargaisons' : 'magasins', t);
    return { ...vendu, sac: e.sac.filter((x) => OBJET.get(x.id)[6] !== a.acheteur) };
  },

  'collection/maj'(e, a) {
    const col = COLLECTION.get(a.collection);
    const piece = col?.pieces[a.piece];
    if (!piece) return e;
    const compte = [...(e.collections[a.collection] || col.pieces.map(() => 0))];
    compte[a.piece] = entier(a.n, 0, piece[1], compte[a.piece]);
    const collections = { ...e.collections, [a.collection]: compte };
    if (!compte.some(Boolean)) delete collections[a.collection];
    return { ...e, collections };
  },
  /** Série complète : elle devient une caisse à vendre au contrebandier. */
  'collection/caisse'(e, a, t) {
    const col = COLLECTION.get(a.collection);
    if (!col) return e;
    const collections = { ...e.collections };
    delete collections[a.collection];
    return ACTIONS['sac/ajouter']({ ...e, collections }, { id: TABLES[col.table].caisse, n: 1 }, t);
  },

  'dette/payer'(e) {
    if (e.profil.dette) return e;
    return { ...e, profil: { ...e.profil, dette: true }, argent: { ...e.argent, banque: Math.max(0, e.argent.banque - PEINE.dette.cout) } };
  },

  'reglages/maj'(e, a) {
    const v = objet(a.valeurs);
    const fusion = { ...e.reglages, ...v };
    for (const k of ['raccourcis', 'modules', 'hypotheses']) if (v[k]) fusion[k] = { ...e.reglages[k], ...objet(v[k]) };
    return { ...e, reglages: assainirReglages(fusion) };
  },
  'reglages/defaut': (e) => ({ ...e, reglages: reglagesInitiaux() }),

  'etat/remplacer': (e, a, t) => ({ ...reprendre(assainir(a.etat), t), pret: true }),
};

export const NOMS_ACTIONS = Object.keys(ACTIONS);

export function reduire(etat, action, maintenant) {
  const f = action && Object.hasOwn(ACTIONS, action.type) ? ACTIONS[action.type] : null;
  return f ? f(etat, action, maintenant) : etat;
}

/** Actions qu'on peut annuler : celles qui changent des données saisies, pas l'affichage ni l'horloge. */
export const annulable = (type) => !/^(reglages|minuteur\/sonne|demarrage)/.test(type);
