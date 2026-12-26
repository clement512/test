// Passe les lignes fabriquées par generer.py dans le même code que l'application, puis note
// ce qu'il faut répondre pour chaque colonne : le signe centré ici, ou rien.
//   node preparer.mjs <dossier>
import { closeSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { LIGNES, bande, encre, mettreALEchelle } from '../../src/moteur/lecture.js';
import { CLASSES } from '../../src/moteur/chiffres.js';

const dossier = process.argv[2];
const meta = JSON.parse(readFileSync(`${dossier}/lignes.json`, 'utf8'));
const brut = readFileSync(`${dossier}/lignes.bin`);
let graine = 7;
const hasard = () => {
  graine = (graine * 1103515245 + 12345) % 2147483648;
  return graine / 2147483648;
};
const f = openSync(`${dossier}/colonnes.bin`, 'w');
const index = [];
let pos = 0;
let rates = 0;
const ecarts = [];
for (const m of meta) {
  const img = { l: m.l, h: m.h, d: brut.subarray(m.pos, m.pos + m.l * m.h * 4) };
  const vraie = m.y1 - m.y0;
  const hauteur = vraie * (0.94 + 0.12 * hasard());
  const e = encre(img, { x0: 0, y0: 0, x1: m.l, y1: m.h }, m.teinte, hauteur);
  const b = e && bande(e, hauteur);
  if (!b) { rates++; continue; }
  ecarts.push(Math.max(Math.abs(b.y0 - m.y0), Math.abs(b.y1 - m.y1)) / vraie);
  let { y0, y1 } = b;
  if (hasard() < 0.4) {
    y0 = m.y0 + (hasard() - 0.5) * 0.14 * vraie;
    y1 = m.y1 + (hasard() - 0.5) * 0.14 * vraie;
  }
  const z = mettreALEchelle(e, y0, y1, (m.grand ? 1.45 : 1) * (0.95 + 0.1 * hasard()));
  const rep = Buffer.alloc(z.l, CLASSES.length - 1);
  const centres = m.cx.map((c) => c / z.px);
  for (let x = 0; x < z.l; x++) {
    let k = 0;
    for (let i = 1; i < centres.length; i++) if (Math.abs(centres[i] - x - 0.5) < Math.abs(centres[k] - x - 0.5)) k = i;
    const d = Math.abs(centres[k] - x - 0.5);
    const signe = m.texte[k];
    const large = signe === '.' ? 1.6 : 2.1;
    if (d <= large) rep[x] = CLASSES.indexOf(signe);
    else if (d <= large + 1.1) rep[x] = 255;
  }
  const pix = Buffer.alloc(LIGNES * z.l);
  for (let i = 0; i < pix.length; i++) pix[i] = Math.round(Math.min(1, z.v[i]) * 255);
  writeSync(f, pix);
  writeSync(f, rep);
  index.push([pos, z.l]);
  pos += pix.length + rep.length;
}
closeSync(f);
writeFileSync(`${dossier}/colonnes.json`, JSON.stringify(index));
ecarts.sort((a, b) => a - b);
const q = (p) => ecarts[Math.floor(ecarts.length * p)]?.toFixed(3);
console.log(`${index.length} lignes prêtes, ${rates} sans texte trouvé ; écart de cadrage médian ${q(0.5)}, 95 % ${q(0.95)}, 99 % ${q(0.99)}`);
