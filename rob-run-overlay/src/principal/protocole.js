// Sert les fichiers de l'interface sous app://perpete/. Rien d'autre n'est accessible,
// et la page n'a le droit de contacter aucun serveur.
import path from 'node:path';
import { readFile } from 'node:fs/promises';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
const DOSSIERS = new Set(['ui', 'moteur', 'donnees']);

export const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self' data:",
  "connect-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');

/** Chemin réel d'une adresse app://, ou null si elle sort des dossiers permis. */
export function resoudre(racine, adresse) {
  let url;
  let relatif;
  try {
    url = new URL(adresse);
    relatif = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (url.protocol !== 'app:' || url.host !== 'perpete' || relatif.includes('\0') || relatif.includes('\\')) return null;
  const chemin = path.resolve(racine, `.${path.posix.normalize(relatif)}`);
  const interieur = path.relative(racine, chemin);
  if (!interieur || interieur.startsWith('..') || path.isAbsolute(interieur)) return null;
  if (!DOSSIERS.has(interieur.split(path.sep)[0]) || !TYPES[path.extname(chemin)]) return null;
  return chemin;
}

export function servir(racine) {
  return async (requete) => {
    const chemin = resoudre(racine, requete.url);
    if (!chemin) return new Response('', { status: 404 });
    try {
      const corps = await readFile(chemin);
      return new Response(corps, {
        headers: { 'content-type': TYPES[path.extname(chemin)], 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' },
      });
    } catch {
      return new Response('', { status: 404 });
    }
  };
}
