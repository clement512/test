// Ouvre une maquette PNG (8 bits, sans entrelacement) sous la forme attendue par le lecteur : bleu, vert, rouge, alpha.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const paeth = (a, b, c) => {
  const p = a + b - c;
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

export function ouvrir(nom) {
  const f = readFileSync(new URL(`${nom}.png`, import.meta.url));
  const l = f.readUInt32BE(16);
  const h = f.readUInt32BE(20);
  const canaux = { 2: 3, 6: 4 }[f[25]];
  if (f[24] !== 8 || !canaux || f[28]) throw new Error(`${nom} : format PNG non prévu`);
  const morceaux = [];
  for (let p = 8; p < f.length;) {
    const n = f.readUInt32BE(p);
    if (f.toString('latin1', p + 4, p + 8) === 'IDAT') morceaux.push(f.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const brut = inflateSync(Buffer.concat(morceaux));
  const rang = l * canaux;
  let avant = new Uint8Array(rang);
  const d = new Uint8Array(l * h * 4);
  for (let y = 0, p = 0; y < h; y++) {
    const filtre = brut[p++];
    const ligne = new Uint8Array(rang);
    for (let i = 0; i < rang; i++) {
      const a = i >= canaux ? ligne[i - canaux] : 0;
      const b = avant[i];
      const c = i >= canaux ? avant[i - canaux] : 0;
      ligne[i] = brut[p++] + [0, a, b, (a + b) >> 1, paeth(a, b, c)][filtre];
    }
    for (let x = 0; x < l; x++) {
      const [s, t] = [x * canaux, (y * l + x) * 4];
      d[t] = ligne[s + 2];
      d[t + 1] = ligne[s + 1];
      d[t + 2] = ligne[s];
      d[t + 3] = 255;
    }
    avant = ligne;
  }
  return { l, h, d };
}
