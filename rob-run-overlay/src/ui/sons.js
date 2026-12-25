// Petits sons fabriqués sur place : aucun fichier audio à charger.
let contexte = null;
let repos = null;

// Chaque note : fréquence, début, durée (en secondes).
const SONS = {
  valide: [[880, 0, 0.06]],
  discret: [[660, 0, 0.1]],
  pret: [[659, 0, 0.14], [988, 0.13, 0.3]],
  alerte: [[784, 0, 0.12], [784, 0.18, 0.12], [1047, 0.36, 0.28]],
  urgent: [[988, 0, 0.1], [740, 0.12, 0.1], [988, 0.24, 0.1], [740, 0.36, 0.1], [988, 0.48, 0.26]],
};

export function jouer(nom, volume = 0.5) {
  const notes = SONS[nom];
  if (!notes || volume <= 0) return;
  contexte ??= new AudioContext();
  if (contexte.state === 'suspended') contexte.resume();
  // Entre deux sons, la carte son est rendue au jeu.
  clearTimeout(repos);
  repos = setTimeout(() => contexte.suspend(), 2000);
  const t0 = contexte.currentTime + 0.02;
  for (const [frequence, debut, longueur] of notes) {
    const o = contexte.createOscillator();
    const g = contexte.createGain();
    o.type = 'triangle';
    o.frequency.value = frequence;
    g.gain.setValueAtTime(0, t0 + debut);
    g.gain.linearRampToValueAtTime(volume * 0.5, t0 + debut + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + debut + longueur);
    o.connect(g).connect(contexte.destination);
    o.start(t0 + debut);
    o.stop(t0 + debut + longueur + 0.02);
  }
}
