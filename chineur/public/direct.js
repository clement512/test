import { cadrer, enBlob, enBase64, recadrer } from './camera.js';
import { Suivi, enGris } from './suivi.js';

const LARGEUR_SUIVI = 64;
const COTE_IA = 1288;
const CADENCE = 140;       // ms entre deux images de suivi
const ESPACEMENT = 4000;   // ms au minimum entre deux analyses payantes
const ATTENTE_ERREUR = 10_000;

/**
 * Boucle du mode direct.
 * options : { video, cadre, analyser(demande) -> { objets }, peut() -> null | message, surEtat, surObjets, surDeplacement }
 */
export function creerDirect(o) {
  let minuterie = null, suivi = null, envoi = false, prochain = 0, session = 0, vide = false;
  const petit = document.createElement('canvas');
  const ctx = petit.getContext('2d', { willReadFrequently: true });

  function image() {
    const { clientWidth: l, clientHeight: h } = o.cadre;
    if (!l || !h || !o.video.videoWidth) return null;
    const hauteur = Math.max(8, Math.round((LARGEUR_SUIVI * h) / l));
    if (!suivi || suivi.h !== hauteur) {
      petit.width = LARGEUR_SUIVI; petit.height = hauteur;
      suivi = new Suivi(LARGEUR_SUIVI, hauteur);
    }
    cadrer(o.video, l / h, petit, ctx);
    return enGris(ctx.getImageData(0, 0, petit.width, petit.height).data);
  }

  function battre() {
    const g = image();
    if (!g) return o.surEtat('Démarrage de la caméra');
    const e = suivi.voir(g);
    o.surDeplacement(e.suivi, e.dx, e.dy);
    if (envoi) return o.surEtat('Estimation en cours', true);
    if (!e.lisible) return o.surEtat('Trop sombre ou trop près');
    if (!e.nouveau) return o.surEtat(vide ? 'Rien à revendre ici, vise autre chose' : 'Touche un prix pour le détail');
    const refus = o.peut();
    if (refus) { arreter(); return o.surEtat(refus); }
    if (!e.stable) return o.surEtat('Tiens le téléphone immobile');
    if (Date.now() < prochain) return o.surEtat('Encore un instant');
    analyser();
  }

  async function analyser() {
    const moi = session, ancre = suivi.ancrer();
    envoi = true;
    prochain = Date.now() + ESPACEMENT;
    o.surObjets([], true);
    try {
      const { clientWidth: l, clientHeight: h } = o.cadre;
      const k = COTE_IA / Math.max(l, h);
      const vue = document.createElement('canvas');
      vue.width = Math.round(l * k); vue.height = Math.round(h * k);
      cadrer(o.video, l / h, vue, vue.getContext('2d'));
      const photo = await enBlob(vue);
      const { objets } = await o.analyser({ photos: [await enBase64(photo)], largeur: vue.width, hauteur: vue.height });
      const complets = await Promise.all(objets.map(async (x) => ({
        ...x,
        centre: [(x.x1 + x.x2) / 2 / vue.width, (x.y1 + x.y2) / 2 / vue.height],
        photos: [await enBlob(recadrer(vue, x)), photo],
      })));
      if (moi !== session) return;
      vide = objets.length === 0;
      // La scène a pu changer pendant l'attente : les objets rejoignent la liste, sans étiquette sur l'image.
      o.surObjets(complets, suivi.ancre === ancre);
    } catch (err) {
      if (moi !== session) return;
      console.warn(err);
      suivi.oublier();
      prochain = Date.now() + ATTENTE_ERREUR;
      o.surErreur(err);
    } finally {
      if (moi === session) envoi = false;
    }
  }

  function demarrer() {
    arreter();
    suivi = null; envoi = false; vide = false;
    minuterie = setInterval(battre, CADENCE);
  }
  function arreter() {
    session++;
    clearInterval(minuterie);
    minuterie = null;
    o.surDeplacement(false, 0, 0);
  }
  return { demarrer, arreter, actif: () => minuterie !== null };
}
