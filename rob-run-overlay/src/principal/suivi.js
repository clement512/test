// Le suivi automatique, côté programme : il reçoit ce que l'écran et le journal montrent du jeu,
// agit sur la partie, et garde de quoi dire au joueur ce qu'il a noté.
import { comprendre } from '../moteur/journal.js';
import { creerMemoire, machineAApprendre, raconter, surEcran, surJournal, surTemps } from '../moteur/suivi.js';
import { NOMS_MACHINES } from '../moteur/etat.js';
import { MINUTE } from '../donnees/regles.js';

const NOTE = 8000;

export function creerSuivi({ lireEtat, agir, maintenant = Date.now }) {
  let m = creerMemoire();
  let note = null; // phrase affichée quelques secondes dans le jeu
  let histoire = [];
  let proposition = null;

  const annoncer = (texte, duree = NOTE) => { note = { texte, fin: maintenant() + duree }; };

  function retenir({ sorte, texte }) {
    const quand = maintenant();
    const dernier = histoire.at(-1);
    const suite = dernier?.sorte === sorte && quand - dernier.quand < 10 * MINUTE;
    histoire = [...(suite ? histoire.slice(0, -1) : histoire), { sorte, texte, quand }].slice(-20);
    // Devant le bureau, les montants changent sans arrêt : une phrase suffit.
    if (!suite || sorte !== 'bureau') annoncer(texte);
  }

  function faire(actions) {
    for (const action of actions) {
      const avant = lireEtat();
      agir(action);
      const dit = raconter(avant, lireEtat(), action);
      if (dit) retenir(dit);
    }
  }

  return {
    annoncer,
    /** passe : ces lignes étaient déjà dans le journal quand on a commencé à le suivre. */
    surMessages(messages, passe) {
      // Un journal qui se tait depuis longtemps raconte une partie finie.
      if (passe && maintenant() - messages.at(-1).heure > 10 * MINUTE) return;
      for (const { heure, texte } of messages) {
        const evenement = comprendre(texte);
        if (evenement) faire(surJournal(m, evenement, heure, lireEtat(), passe));
      }
    },
    /** Renvoie vrai s'il faut revoir l'écran vite : un premier indice attend d'être confirmé. */
    surLecture(lu, t) {
      faire(surEcran(m, lu, t, lireEtat()));
      return m.indice !== null;
    },
    battre(jeuOuvert) { faire(surTemps(m, maintenant(), lireEtat(), jeuOuvert)); },
    /** Le joueur lance un minuteur juste après avoir touché une machine inconnue : c'est sans doute la bonne. */
    surActionDuJoueur(action) {
      if (action.type === 'minuteur/lancer') proposition = machineAApprendre(m, action.genre, maintenant(), lireEtat());
    },
    repondre(oui) {
      if (proposition) agir({ type: 'reglages/maj', valeurs: { suivi: { machines: { ...lireEtat().reglages.suivi.machines, [proposition.nom]: oui ? proposition.genre : 'rien' } } } });
      proposition = null;
    },
    recommencer() { m = creerMemoire(); proposition = null; },
    infos: () => ({ note, histoire, proposition: proposition && { nom: proposition.nom, minuteur: NOMS_MACHINES[proposition.genre] } }),
  };
}
