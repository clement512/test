// Lecture et écriture de la sauvegarde. Une coupure pendant l'écriture ne doit jamais tout perdre :
// on écrit à côté, on garde la version précédente, puis on remplace.
import fs from 'node:fs';
import path from 'node:path';

const lireJson = (fichier) => {
  try {
    const v = JSON.parse(fs.readFileSync(fichier, 'utf8'));
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
};

export function creerStockage(dossier, nom = 'partie') {
  const fichier = path.join(dossier, `${nom}.json`);
  const precedent = path.join(dossier, `${nom}.precedent.json`);
  const temporaire = path.join(dossier, `${nom}.tmp`);
  let dernier = null;

  return {
    dossier,
    fichier,
    /** { donnees, origine } : 'fichier', 'precedent' ou 'neuf'. */
    lire() {
      const donnees = lireJson(fichier);
      if (donnees) return { donnees, origine: 'fichier' };
      if (fs.existsSync(fichier)) {
        // Illisible : on le met de côté au lieu de l'écraser.
        try {
          fs.renameSync(fichier, path.join(dossier, `${nom}.illisible.json`));
        } catch { /* le dossier est peut-être protégé : on continue avec la copie */ }
      }
      const secours = lireJson(precedent);
      return secours ? { donnees: secours, origine: 'precedent' } : { donnees: null, origine: 'neuf' };
    },
    /** Renvoie null si tout va bien, sinon le message d'erreur. */
    ecrire(etat) {
      const texte = JSON.stringify(etat);
      if (texte === dernier) return null;
      try {
        fs.mkdirSync(dossier, { recursive: true });
        const f = fs.openSync(temporaire, 'w');
        try {
          fs.writeSync(f, texte);
          fs.fsyncSync(f);
        } finally {
          fs.closeSync(f);
        }
        if (lireJson(fichier)) fs.copyFileSync(fichier, precedent);
        fs.renameSync(temporaire, fichier);
        dernier = texte;
        return null;
      } catch (e) {
        return e.message;
      }
    },
  };
}
