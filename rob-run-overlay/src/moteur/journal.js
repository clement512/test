// Comprend le journal du jeu (Player.log). Du texte entre, des événements sortent : ni fichier ni horloge ici.
//
// Chaque message commence par « [date heure] [numéro d'image] », suivi du texte sur la même ligne ou la suivante,
// puis d'une longue pile d'appels sans intérêt :
//   [2026-11-24 03:46:00.453] [144707]
//   [Info] Use target: police_car_name via VehicleTargetProvider
//   UnityEngine.Logger:Log(LogType, Object)
import { CIBLES_CONNUES, DECORS, FOURNISSEURS, MACHINES, ROLES } from '../donnees/journal.js';

const ENTETE = /^\s*\[(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d):(\d\d)(?:[.,](\d{1,3}))?\]\s*(?:\[\d+\]\s*)?(.*)$/;
const LIGNE_MAX = 20_000;

/** Lit le journal morceau par morceau et rend les messages complets : { heure, texte }. heure : null si elle manque. */
export function creerLecteur() {
  let reste = '';
  let heure = null;
  return (morceau) => {
    const lignes = (reste + morceau).split('\n');
    reste = lignes.pop();
    if (reste.length > LIGNE_MAX) reste = '';
    const messages = [];
    for (const ligne of lignes) {
      const premier = ligne.charCodeAt(0);
      // Neuf lignes sur dix sont des piles d'appels : on les passe sans les examiner.
      if (heure === null && premier !== 91 && premier !== 32) continue;
      const e = ENTETE.exec(ligne.slice(0, LIGNE_MAX));
      if (e) {
        const [, an, mois, jour, h, m, s, ms = '0'] = e;
        heure = new Date(an, mois - 1, jour, h, m, s, ms.padEnd(3, '0')).getTime();
      }
      const texte = (e ? e[8] : ligne).trim();
      if (!texte) continue;
      if (heure !== null) messages.push({ heure, texte });
      else if (/^\[[A-Za-z]{2,20}\] /.test(texte)) messages.push({ heure: null, texte });
      heure = null;
    }
    return messages;
  };
}

const souder = (mot) => mot.toLowerCase().replace(/[^a-z]/g, '');
/** « LocationLootNodeTargetProvider » → « location_loot_node » */
const nomFournisseur = (mot) => mot.replace(/_?Target_?Provider$/i, '').replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

/** À quoi sert cette cible ? appris : noms de machines que le joueur a lui-même associés à un minuteur. */
export function classerCible(nom, fournisseur, appris = {}) {
  const genre = Object.hasOwn(appris, nom) ? appris[nom] : MACHINES.find(([motif]) => motif.test(nom))?.[1];
  if (genre === 'bureau') return { sorte: 'bureau' };
  if (genre && genre !== 'rien') return { sorte: 'machine', genre };
  const connue = CIBLES_CONNUES.find(([motif]) => motif.test(nom));
  return { sorte: connue?.[1] ?? (Object.hasOwn(FOURNISSEURS, fournisseur) ? FOURNISSEURS[fournisseur] : 'autre') };
}

/** Traduit un message en événement, ou null s'il ne nous dit rien. */
export function comprendre(texte) {
  let m = /\buse target:?\s+["']?([^\s"']+)["']?\s+via\s+(\w+)/i.exec(texte);
  if (m) return { type: 'cible', nom: m[1].toLowerCase(), fournisseur: nomFournisseur(m[2]) };
  m = /\bNetworkStep\b[^"]*"(\w+)"/.exec(texte);
  if (m) return { type: 'reseau', etape: m[1] };
  if (/\bGame\.Quit\b/.test(texte)) return { type: 'quitter' };
  if (/\bReadyForUpdatesMessage\b/.test(texte)) return { type: 'present' };
  m = /([\w.]+)["']?\s*-+>\s*["']?([\w.]+)/.exec(texte);
  if (!m) return null;
  if (/\bitem switched\b/i.test(texte)) return { type: 'main', de: m[1].toLowerCase(), vers: m[2].toLowerCase() };
  const [de, vers] = [souder(m[1]), souder(m[2])];
  // Un rôle ou un décor n'est retenu que si les deux côtés de la flèche sont dans la même liste connue.
  if (Object.hasOwn(ROLES, de) && Object.hasOwn(ROLES, vers)) return { type: 'lieu', ou: ROLES[vers] };
  if (Object.hasOwn(DECORS, de) && Object.hasOwn(DECORS, vers)) return { type: 'lieu', ou: DECORS[vers] };
  return /\bstate\b/i.test(texte) ? { type: 'etat', de, vers } : null;
}

/** Un nom de code du jeu, comme « InRealmNotInBattle » ou « location-city », et pas un pseudo. */
const duJeu = (mot) => /^["']?(?:(?:[A-Z][a-z]+){2,}|[a-z0-9]+(?:[_-][a-z0-9]+)+)["']?$/.test(mot);

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Retire d'un message ce qui pourrait désigner quelqu'un : adresses, identifiants, dossiers, pseudos.
 * noms : mots à cacher en plus, comme le nom de la session Windows.
 */
export function anonymiser(texte, noms = []) {
  let t = texte;
  for (const n of noms) if (n && n.length > 2) t = t.replace(new RegExp(echapper(n), 'gi'), '<nom>');
  return t
    .replace(/[A-Za-z]:[\\/][^"']*|\/(?:home|Users)\/[^"']*/g, '<dossier>')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '<adresse>')
    .replace(/\b(\w*(?:user|nick|login|player|account|ticket|token|steam)\w*)(\s*[=:]\s*)("[^"]*"|'[^']*'|[^\s,;)]+)/gi, '$1$2<caché>')
    .replace(/\b(\w*(?:Id|ID|_id|uid)|id)(\s*[=:]\s*)("[^"]*"|[^\s,;)]+)/g, '$1$2<caché>')
    .replace(/\b(\w*name\w*)(\s*[=:]\s*)("[^"]*"|'[^']*'|[^\s,;)]+)/gi, (tout, cle, signe, v) => (duJeu(v) ? tout : `${cle}${signe}<caché>`))
    .replace(/(["'])((?:(?!\1).)+)\1/g, (tout, g, mot) => (duJeu(mot) ? tout : `${g}<texte>${g}`))
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/g, '<ip>')
    .replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:games|com|net|org|io|ru|eu|gg)\b\.?/gi, '<serveur>')
    .replace(/\b(?=[\w-]*\d)[0-9a-f]{8}(?:-?[0-9a-f]{4}){3}-?[0-9a-f]{12}\b/gi, '<code>')
    .replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{12,}\b/gi, '<code>')
    .replace(/\d{5,}/g, '<n>');
}

/** Un extrait partageable : les derniers messages dans l'ordre, puis chaque sorte de message avec son nombre. */
export function extrait(messages, noms = []) {
  const deux = (n) => String(n).padStart(2, '0');
  const horloge = (t) => { const d = new Date(t); return `${deux(d.getHours())}:${deux(d.getMinutes())}:${deux(d.getSeconds())}`; };
  const suite = [];
  const sortes = new Map();
  for (const { heure, texte } of messages) {
    const propre = anonymiser(texte, noms).slice(0, 300);
    const dernier = suite.at(-1);
    if (dernier?.propre === propre) dernier.n++;
    else suite.push({ heure, propre, n: 1 });
    const sorte = propre.replace(/\d+/g, '#');
    sortes.set(sorte, (sortes.get(sorte) || 0) + 1);
  }
  const lignes = suite.slice(-600).map((l) => `${l.heure ? horloge(l.heure) : '--:--:--'} ${l.propre}${l.n > 1 ? ` (${l.n} fois)` : ''}`);
  const compte = [...sortes].sort((a, b) => b[1] - a[1]).slice(0, 400).map(([s, n]) => `${String(n).padStart(6)}  ${s}`);
  return `Les derniers messages, dans l’ordre\n\n${lignes.join('\n')}\n\nToutes les sortes de messages\n\n${compte.join('\n')}\n`;
}
