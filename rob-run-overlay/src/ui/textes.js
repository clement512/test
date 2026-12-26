// Les phrases affichées, communes à l'overlay en jeu et au panneau.
import { ACHAT } from '../moteur/plan.js';
import { court, duree } from '../moteur/format.js';
import { HEURE, MINUTE } from '../donnees/regles.js';

export const heures = (h) => duree(h * HEURE);
export const parHeure = (n) => `${court(n)} par heure`;
export const leNom = (id) => ACHAT.get(id).le;

const JOUR_SEMAINE = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
const HEURE_LOCALE = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
export const heureLocale = (t) => HEURE_LOCALE.format(t);
/** « mercredi à 18:49 » */
export const quand = (t) => `${JOUR_SEMAINE.format(t)} à ${heureLocale(t)}`;

/** Ce qu'il faut faire maintenant : une phrase et sa raison. */
export function direAction(plan) {
  const u = plan.urgence;
  if (u) return { titre: u.titre, detail: u.detail, niveau: u.niveau, urgence: u };
  const a = plan.action;
  if (a.type === 'achat') {
    const verbe = a.id === 'compte' ? 'Ouvre' : 'Achète';
    const pour = a.vise !== a.id ? `Une étape vers ${leNom(a.vise)}.` : `Remboursé en ${heures(a.remboursement)} de jeu.`;
    return { titre: `${verbe} ${leNom(a.id)}`, detail: `${court(a.cout)}. ${pour}`, niveau: 0 };
  }
  if (a.vise) {
    return { titre: `Gagne encore ${court(a.manque)}`, detail: `Pour ${leNom(a.etape)}, dans ${heures(a.attente)} environ.`, niveau: 0 };
  }
  if (plan.objectifAtteint) return { titre: 'Objectif atteint', detail: 'Tu as tes 40 ans sur ce serveur.', niveau: 0 };
  return { titre: 'Braque, vends, recommence', detail: `Encore ${court(a.manque)} pour une année de plus.`, niveau: 0 };
}

// --- Suivi automatique ---

/** Le risque, dit de la même façon partout où l'on peut activer le suivi. */
export const RISQUE = 'Kefir interdit les logiciels non autorisés et ceux qui extraient des données du jeu. Il n’a rien dit de ceux qui lisent l’écran ou le journal : un bannissement est possible, c’est à toi de décider.';

const ilYA = (ms) => (ms < 5000 ? 'à l’instant' : ms < MINUTE ? `il y a ${Math.round(ms / 1000)} s` : `il y a ${duree(ms)}`);

/** Où en est la lecture de l'écran. etat : « bien », « souci », ou rien quand il n'y a qu'à attendre. */
export function direEcran({ ecran, pause }, t) {
  if (ecran.statut === 'absent') return { texte: 'J’attends la fenêtre de ROB RUN.' };
  if (pause && ecran.statut === 'lu') return { etat: 'bien', texte: 'Ça marche. En pause tant que ce panneau est devant le jeu.' };
  if (pause && ['attente', 'derriere'].includes(ecran.statut)) return { texte: 'ROB RUN est ouvert. Je commencerai à lire quand tu fermeras ce panneau.' };
  if (ecran.statut === 'attente') return { texte: 'ROB RUN est ouvert. J’attends de voir la mini-carte ou ton sac.' };
  if (ecran.statut === 'derriere') return { texte: `« ${ecran.devant} » passe devant ROB RUN. Je lirai quand le jeu reviendra devant.` };
  if (ecran.statut === 'noir') return { etat: 'souci', texte: 'L’image du jeu reste noire. Dans ses options d’affichage, choisis « fenêtré sans bordure ».' };
  if (ecran.statut === 'illisible') return { etat: 'souci', texte: 'Je vois ROB RUN, mais je n’y lis rien. Il doit remplir tout l’écran, de préférence en « fenêtré sans bordure » et sans HDR. Si ça continue, prends une image plus bas.' };
  return { etat: 'bien', texte: `Ça marche. Dernière lecture ${ilYA(t - ecran.lu)}.` };
}

const SANS_JOURNAL = 'Dans Steam : clic droit sur ROB RUN, Propriétés, Options de lancement. Si « -nolog » y est, retire-le, puis relance le jeu.';

export function direJournal({ journal, ouvert }, t) {
  if (!journal.fichier) return ouvert ? { etat: 'souci', texte: `Je ne trouve pas le journal du jeu. ${SANS_JOURNAL}` } : { texte: 'J’attends que ROB RUN écrive son journal.' };
  if (!ouvert) return { texte: 'Journal trouvé. J’attends que ROB RUN soit ouvert.' };
  if (t - journal.ecrit > 3 * MINUTE) return { etat: 'souci', texte: `ROB RUN est ouvert, mais il n’écrit rien dans son journal. ${SANS_JOURNAL}` };
  return { etat: 'bien', texte: `Ça marche. Dernière ligne ${ilYA(t - journal.ecrit)}.` };
}

/** Le premier problème du suivi, en une phrase, ou null. */
export function souciDuSuivi(suivi, t) {
  if (suivi.ecran && direEcran(suivi, t).etat === 'souci') return 'Je n’arrive pas à lire l’écran du jeu : ventes et billets ne se comptent plus tout seuls.';
  if (suivi.journal && direJournal(suivi, t).etat === 'souci') return 'Le journal du jeu ne s’écrit pas : les minuteurs de ta base ne partiront pas tout seuls.';
  return null;
}
