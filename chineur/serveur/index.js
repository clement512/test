import http from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { creerIA, messageErreur } from './ia.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const PORT = Number(process.env.PORT) || 3000;
const CODE = process.env.CODE_ACCES || '';
// Sans code d'accès, n'importe qui pourrait dépenser le crédit d'IA : on reste sur cette machine.
const HOTE = CODE ? '0.0.0.0' : '127.0.0.1';
const LIMITE_JOUR = Number(process.env.ANALYSES_PAR_JOUR) || 300;
const TAILLE_MAX = 12 * 1024 * 1024;
const CONSERVATION = 30 * 60 * 1000;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const SECURITE = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
};

// Les analyses continuent même si le téléphone perd le réseau : la même demande retrouve son résultat.
const travaux = new Map();
let compteur = { jour: '', n: 0 };

// Le client lit les identifiants dans l'environnement. Il est créé au premier appel.
let ia;
const outil = (nom) => async (demande, etape) => {
  ia ??= creerIA({ client: new Anthropic(), modele: process.env.MODELE || undefined, modeleDirect: process.env.MODELE_DIRECT || undefined });
  return ia[nom](demande, etape);
};
const ROUTES = new Map([['/api/estimer', [outil('estimer'), 4]], ['/api/decrire', [outil('decrire'), 1]], ['/api/direct', [outil('direct'), 1]]]);

const decoder = (v) => { try { return decodeURIComponent(v ?? ''); } catch { return ''; } };
const condense = (s) => createHash('sha256').update(s).digest();
const codeValide = (recu) => !CODE || timingSafeEqual(condense(String(recu ?? '')), condense(CODE));

function json(res, statut, corps) {
  res.writeHead(statut, { ...SECURITE, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(corps));
}

async function lireCorps(req) {
  const morceaux = [];
  let taille = 0;
  for await (const m of req) {
    taille += m.length;
    if (taille > TAILLE_MAX) return null;
    morceaux.push(m);
  }
  return Buffer.concat(morceaux).toString('utf8');
}

function valider(brut, max) {
  let d;
  try { d = JSON.parse(brut); } catch { return null; }
  const { id, photos, prix = null, note = '', largeur = 0, hauteur = 0 } = d ?? {};
  if (typeof id !== 'string' || !/^[\w-]{8,64}$/.test(id)) return null;
  if (!Array.isArray(photos) || photos.length < 1 || photos.length > max) return null;
  // « /9j/ » : début en base64 de tout fichier JPEG.
  if (!photos.every((p) => typeof p === 'string' && p.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(p))) return null;
  if (prix !== null && !(typeof prix === 'number' && prix >= 0 && prix < 1e6)) return null;
  if (typeof note !== 'string') return null;
  if (![largeur, hauteur].every((n) => Number.isInteger(n) && n >= 0 && n <= 2576)) return null;
  return { id, photos, prix, note: note.slice(0, 500), largeur, hauteur };
}

function lancer(cle, fonction, demande) {
  const travail = { ecouteurs: new Set(), etape: null, fin: null };
  const diffuser = (m) => { for (const f of travail.ecouteurs) f(m); };
  travaux.set(cle, travail);
  fonction(demande, (texte) => {
    if (texte === travail.etape) return;
    travail.etape = texte;
    diffuser({ type: 'etape', texte });
  }).then(
    (resultat) => { travail.fin = { type: 'resultat', resultat }; },
    (err) => {
      console.error(new Date().toISOString(), err);
      travail.fin = { type: 'erreur', message: messageErreur(err) };
      travaux.delete(cle);
    },
  ).then(() => {
    diffuser(travail.fin);
    setTimeout(() => travaux.delete(cle), CONSERVATION).unref();
  });
  return travail;
}

async function api(req, res, fonction, max) {
  if (!codeValide(decoder(req.headers['x-code-acces']))) {
    await new Promise((r) => setTimeout(r, 1000));
    return json(res, 401, { message: 'Code d’accès manquant ou incorrect. Saisis-le dans les réglages.' });
  }
  const brut = await lireCorps(req);
  if (brut === null) return json(res, 413, { message: 'Les photos sont trop lourdes. Enlèves-en une.' });
  const demande = valider(brut, max);
  if (!demande) return json(res, 400, { message: 'Photos illisibles. Reprends-les.' });

  const cle = `${req.url}:${demande.id}`;
  let travail = travaux.get(cle);
  if (!travail) {
    const jour = new Date().toISOString().slice(0, 10);
    if (compteur.jour !== jour) compteur = { jour, n: 0 };
    if (compteur.n >= LIMITE_JOUR) return json(res, 429, { message: 'La limite d’analyses du jour est atteinte. Elle repart demain.' });
    compteur.n++;
    travail = lancer(cle, fonction, demande);
  }

  // Une ligne JSON par message ; les « ping » évitent les coupures pendant les longues recherches.
  res.writeHead(200, {
    ...SECURITE, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no',
  });
  const envoyer = (m) => {
    res.write(JSON.stringify(m) + '\n');
    if (m.type === 'resultat' || m.type === 'erreur') res.end();
  };
  if (travail.fin) return envoyer(travail.fin);
  if (travail.etape) envoyer({ type: 'etape', texte: travail.etape });
  travail.ecouteurs.add(envoyer);
  const ping = setInterval(() => envoyer({ type: 'ping' }), 10_000);
  res.on('close', () => { clearInterval(ping); travail.ecouteurs.delete(envoyer); });
}

async function fichier(req, res) {
  let chemin;
  try { chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return json(res, 400, {}); }
  if (chemin === '/') chemin = '/index.html';
  const complet = path.join(PUBLIC, chemin);
  const type = TYPES[path.extname(complet)];
  if (!complet.startsWith(PUBLIC + path.sep) || !type) return json(res, 404, { message: 'Page introuvable' });
  try {
    const contenu = await readFile(complet);
    res.writeHead(200, { ...SECURITE, 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : contenu);
  } catch {
    json(res, 404, { message: 'Page introuvable' });
  }
}

const serveur = http.createServer((req, res) => {
  const suite = req.method === 'POST' && ROUTES.has(req.url) ? api(req, res, ...ROUTES.get(req.url))
    : req.method === 'GET' || req.method === 'HEAD' ? fichier(req, res)
    : json(res, 405, { message: 'Méthode non autorisée' });
  Promise.resolve(suite).catch((err) => {
    console.error(err);
    if (!res.headersSent) json(res, 500, { message: 'Erreur du serveur' }); else res.end();
  });
});

serveur.listen(PORT, HOTE, () => {
  console.log(`Chineur : http://localhost:${serveur.address().port}`);
  if (!CODE) console.log('CODE_ACCES non défini : accessible depuis cette machine uniquement.');
});
