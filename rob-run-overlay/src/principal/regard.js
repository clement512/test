// Regarde l'écran pendant la partie, pour y lire l'argent et la mini-carte.
// Seulement quand la fenêtre du jeu est ouverte. Chaque image est lue en mémoire puis oubliée :
// elle n'est ni enregistrée ni envoyée. Ce qui touche à Electron arrive en paramètre.
import { lireEcran, toutNoir } from '../moteur/lecture.js';

const JEU = /^rob[\s-]?run\s*[™®]?(\s+v?[\d.]+\w*)?$/i;
const etrangere = (nom) => nom.trim() && !/^Perpète/.test(nom);

const VITE = 700; // une fenêtre du jeu est ouverte, ou la souris bouge librement
const TRANQUILLE = 2500; // pareil, mais rien ne change depuis un moment
const DEHORS = 8000; // en jeu, hors de la ville : on guette l'entrée
const EN_VILLE = 20_000;
const SANS_JEU = 5000;
const DERRIERE = 15_000; // une autre fenêtre est devant le jeu : un coup d'œil de temps en temps

/**
 * titres() : noms des fenêtres, de la première à la dernière. souris() : { x, y }.
 * capturer(point ou numéro d'écran, entiere) : { l, h, d, ecran }, ou null. cache() : notre panneau couvre le jeu.
 * surLecture(lu, t) : renvoie vrai pour revoir l'écran bientôt. enVille() : pour espacer les coups d'œil.
 * vivant() : le jeu écrit dans son journal, donc il tourne, même si je ne reconnais pas le nom de sa fenêtre.
 */
export function creerRegard({ titres, souris, capturer, cache, enVille, surLecture, vivant = () => false, lire = lireEcran, maintenant = Date.now }) {
  const transparentes = new Set(); // fenêtres posées devant le jeu qui ne le cachent pas : autres overlays
  let statut = 'absent';
  let ouvert = false;
  let devant = null;
  let dernier = -Infinity;
  let lu = null; // dernière fois que quelque chose a été lu
  let vide = null; // depuis quand plus rien ne se lit
  let noir = null;
  let ecran = null; // écran où le jeu a été lu
  let place = { x: 0, y: 0 };
  let bouge = -Infinity;
  let fenetre = false;
  let presse = false;
  let cle = '';
  let calme = 0;
  let occupe = false;

  function attente(t) {
    if (statut === 'absent') return SANS_JEU;
    if (statut === 'derriere') return DERRIERE;
    if (presse || fenetre || t - bouge < 2000) return calme < 8 ? VITE : TRANQUILLE;
    return enVille() ? EN_VILLE : DEHORS;
  }

  function suivreSouris(t) {
    const p = souris();
    if (Math.abs(p.x - place.x) + Math.abs(p.y - place.y) > 6) {
      if (t - bouge > 2000) calme = 0;
      bouge = t;
    }
    place = p;
  }

  /** Rien à voir : normal pendant un chargement, pas pendant une minute. */
  function toutEstNoir(t) {
    noir ??= t;
    if (t - noir > 60_000) statut = 'noir';
  }

  function noter(image, t) {
    if (toutNoir(image)) { toutEstNoir(t); return; }
    noir = null;
    const vu = lire(image);
    const quelqueChose = Boolean(vu.zone || vu.fenetre);
    if (devant && !quelqueChose) return;
    // Lisible malgré la fenêtre de devant : c'est un overlay, on ne s'en occupe plus.
    if (devant) transparentes.add(devant);
    devant = null;
    if (quelqueChose) {
      ecran = image.ecran;
      lu = t;
      vide = null;
      statut = 'lu';
    } else {
      vide ??= t;
      if (t - vide > 10_000) ecran = null;
      // Dans un menu ou devant un verdict, il n'y a rien à lire. Longtemps, c'est qu'il y a un problème.
      statut = t - vide > 3 * 60_000 ? 'illisible' : 'attente';
    }
    fenetre = Boolean(vu.fenetre);
    const nouvelle = JSON.stringify(vu);
    calme = nouvelle === cle ? calme + 1 : 0;
    cle = nouvelle;
    presse = surLecture(vu, t) === true;
  }

  async function regarder(lireLEcran) {
    const noms = await titres().catch(() => []);
    const rang = noms.findIndex((n) => JEU.test(n.trim()));
    ouvert = rang >= 0 || vivant();
    if (!ouvert) {
      statut = 'absent';
      fenetre = false;
      vide = null;
      noir = null;
      return;
    }
    if (statut === 'absent') statut = 'attente';
    // Panneau de Perpète ouvert devant le jeu : on garde le dernier état connu.
    if (!lireLEcran || cache()) return;
    const autres = noms.filter(etrangere);
    const dessus = rang < 0 ? autres.slice(0, 1) : autres.slice(0, autres.findIndex((n) => JEU.test(n.trim())));
    devant = dessus.find((n) => !transparentes.has(n)) ?? null;
    if (devant) statut = 'derriere';
    const image = await capturer(ecran ?? place);
    if (image) noter(image, maintenant());
    else toutEstNoir(maintenant());
  }

  return {
    /** À appeler quatre fois par seconde. lireLEcran : faux pour savoir seulement si le jeu est ouvert. */
    async tic(lireLEcran) {
      const t = maintenant();
      if (lireLEcran) suivreSouris(t);
      if (occupe || t - dernier < (lireLEcran ? attente(t) : SANS_JEU)) return;
      occupe = true;
      dernier = t;
      try {
        await regarder(lireLEcran);
      } catch {
        // Capture refusée, par exemple quand la session Windows est verrouillée : on réessaie plus tard.
        if (ouvert) toutEstNoir(t);
      } finally {
        occupe = false;
      }
    },
    /** Une image de l'écran du jeu, à la demande du joueur. */
    photographier: () => capturer(ecran ?? souris(), true),
    infos: () => ({ statut, ouvert, devant, lu, ecran }),
  };
}
