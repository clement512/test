// Suit le journal du jeu (Player.log) pendant que le jeu l'écrit.
// Lecture seule : rien n'est jamais créé ni modifié dans le dossier du jeu.
import fs from 'node:fs/promises';
import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { creerLecteur, extrait } from '../moteur/journal.js';

const NOM = 'Player.log';
const PRECEDENT = 'Player-prev.log';
const MO = 2 ** 20;
/** Au premier coup d'œil, la fin du journal suffit pour savoir où en est la partie. */
const DEBUT = 3 * MO;
const QUART = 15 * 60_000;

/** Les dossiers où le jeu peut écrire son journal : le sien d'abord, puis tout dossier voisin au nom proche. */
export async function dossiersDuJeu(localLow) {
  const dossiers = [path.join(localLow, 'Kefir', 'ROB RUN')];
  const sous = async (d) => (await fs.readdir(d, { withFileTypes: true }).catch(() => [])).filter((x) => x.isDirectory()).map((x) => path.join(d, x.name));
  for (const editeur of await sous(localLow)) for (const jeu of await sous(editeur)) if (/rob.?run/i.test(path.basename(jeu))) dossiers.push(jeu);
  return [...new Set(dossiers)];
}

const infosFichier = async (fichier) => {
  const s = await fs.stat(fichier).catch(() => null);
  return s?.isFile() ? s : null;
};

/** Lit un morceau du fichier. Ouvrir et refermer à chaque fois laisse le jeu le renommer quand il veut. */
async function lireMorceau(fichier, debut, longueur) {
  const f = await fs.open(fichier, 'r');
  try {
    const tampon = Buffer.allocUnsafe(longueur);
    const { bytesRead } = await f.read(tampon, 0, longueur, debut);
    return tampon.subarray(0, bytesRead);
  } finally {
    await f.close();
  }
}

/**
 * dossiers : fonction qui donne les dossiers à regarder. surMessages(liste, passe) : reçoit [{ heure, texte }],
 * dans l'ordre, avec l'heure de cet ordinateur. passe : c'est ce que le journal contenait avant qu'on le suive.
 * À appeler une fois par seconde environ avec tic().
 */
export function creerSuiveur({ dossiers, surMessages, maintenant = Date.now }) {
  let cours = null; // { fichier, position, numero, lire, decoder, decalage }
  let occupe = false;
  let ecrit = null;
  let messages = 0;
  let regarde = false; // un premier coup d'œil a eu lieu, qu'il y ait un journal ou non

  const ouvrir = (fichier, position, numero) => ({ fichier, position, numero, lire: creerLecteur(), decodeur: new StringDecoder('utf8'), decalage: 0 });

  async function chercher() {
    let choisi = null;
    for (const d of await dossiers()) {
      const fichier = path.join(d, NOM);
      const s = await infosFichier(fichier);
      if (s && (!choisi || s.mtimeMs > choisi.s.mtimeMs)) choisi = { fichier, s };
    }
    if (!choisi) return null;
    ecrit = choisi.s.mtimeMs;
    return ouvrir(choisi.fichier, Math.max(0, choisi.s.size - DEBUT), choisi.s.ino);
  }

  /** Le journal ne dit pas dans quel fuseau il écrit l'heure : on le déduit du dernier message. */
  function dater(lus, reference) {
    const dernier = lus.findLast((m) => m.heure !== null);
    if (dernier) cours.decalage = Math.round((reference - dernier.heure) / QUART) * QUART;
    let t = reference;
    for (let i = lus.length - 1; i >= 0; i--) {
      if (lus[i].heure !== null) t = Math.min(t, lus[i].heure + cours.decalage);
      lus[i].heure = t;
    }
    return lus;
  }

  async function avancer() {
    let premier = false;
    let s = cours && await infosFichier(cours.fichier);
    if (!s) {
      cours = await chercher();
      premier = true;
      s = cours && await infosFichier(cours.fichier);
      if (!s) return;
    }
    // Au lancement du jeu, l'ancien journal est renommé et un neuf commence.
    if (s.size < cours.position || s.ino !== cours.numero) cours = ouvrir(cours.fichier, 0, s.ino);
    const lus = [];
    while (cours.position < s.size) {
      const morceau = await lireMorceau(cours.fichier, cours.position, Math.min(MO, s.size - cours.position));
      if (!morceau.length) break;
      cours.position += morceau.length;
      lus.push(...cours.lire(cours.decodeur.write(morceau)));
    }
    if (!premier && lus.length) ecrit = maintenant();
    messages += lus.length;
    if (lus.length) surMessages(dater(lus, premier ? Math.min(s.mtimeMs, maintenant()) : maintenant()), premier);
  }

  return {
    async tic() {
      if (occupe) return;
      occupe = true;
      try {
        await avancer();
      } catch { /* fichier verrouillé ou disparu entre deux gestes : on réessaie à la seconde suivante */ } finally {
        occupe = false;
        regarde = true;
      }
    },
    /** Repart de zéro, par exemple après un changement de dossier. */
    oublier() { cours = null; ecrit = null; messages = 0; regarde = false; },
    infos: () => ({ fichier: cours?.fichier ?? null, ecrit, messages, regarde }),
    /** Texte à partager pour améliorer la lecture : le journal en cours et le précédent, sans rien de personnel. */
    async extraire(noms) {
      const dossier = cours ? path.dirname(cours.fichier) : (await dossiers())[0];
      const lus = [];
      for (const nom of [PRECEDENT, NOM]) {
        const fichier = path.join(dossier, nom);
        const s = await infosFichier(fichier);
        if (!s) continue;
        const lire = creerLecteur();
        const morceau = await lireMorceau(fichier, Math.max(0, s.size - 20 * MO), Math.min(s.size, 20 * MO));
        lus.push(...lire(`${morceau.toString('utf8')}\n`));
      }
      return lus.length ? extrait(lus, noms) : null;
    },
  };
}
