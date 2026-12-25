// Les phrases affichées, communes à l'overlay en jeu et au panneau.
import { ACHAT } from '../moteur/plan.js';
import { court, duree } from '../moteur/format.js';
import { HEURE } from '../donnees/regles.js';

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
