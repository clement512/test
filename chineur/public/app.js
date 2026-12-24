import { REGLAGES_DEFAUT, bilan, euros, lirePrix, rentabilite } from './calcul.js';
import * as cam from './camera.js';
import { creerDirect } from './direct.js';
import { ecrire, lire, lister, supprimer } from './stockage.js';

const $ = (id) => document.getElementById(id);
// Dans l'application Android, il n'y a pas de serveur : le téléphone appelle l'IA avec la clé de la personne.
const android = window.ChineurAndroid ?? null;
const OPTIONS = { code: '', cle: '', plafond: 2, modeleDirect: 'claude-opus-5-6' };

// ---------- Outils ----------

/** Crée un élément. Le texte passe toujours par des nœuds texte : rien de ce que renvoie l'IA n'est lu comme du HTML. */
function h(nom, props = {}, ...enfants) {
  const el = document.createElement(nom);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...enfants.flat().filter((e) => e != null && e !== false));
  return el;
}
const SVG = 'http://www.w3.org/2000/svg';
function s(nom, attrs, ...enfants) {
  const el = document.createElementNS(SVG, nom);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...enfants);
  return el;
}
const icone = (nom) => s('svg', { 'aria-hidden': 'true' }, s('use', { href: `#i-${nom}` }));

let urls = [];
function urlDe(blob) { const u = URL.createObjectURL(blob); urls.push(u); return u; }
function libererUrls() { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; }

const dateCourte = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

let minuterie;
function toast(texte) {
  $('toast').textContent = texte;
  $('toast').classList.add('visible');
  clearTimeout(minuterie);
  minuterie = setTimeout(() => $('toast').classList.remove('visible'), 3500);
}

function lireReglages() {
  const base = { ...REGLAGES_DEFAUT, ...OPTIONS };
  try { return { ...base, ...JSON.parse(localStorage.getItem('reglages')) }; } catch { return base; }
}

// ---------- Dépense du jour ----------

const aujourdhui = () => new Date().toLocaleDateString('fr-CA');
function depenseDuJour() {
  try {
    const d = JSON.parse(localStorage.getItem('depense'));
    return d.jour === aujourdhui() ? d.total : 0;
  } catch { return 0; }
}
function ajouterDepense(n) {
  localStorage.setItem('depense', JSON.stringify({ jour: aujourdhui(), total: depenseDuJour() + (n || 0) }));
  dessinerDepense();
}
const dollars = (n) => `${n.toFixed(2).replace('.', ',')} $`;
function dessinerDepense() { $('depense').textContent = `Environ ${dollars(depenseDuJour())} d’IA aujourd’hui`; }

// ---------- Appels à l'IA ----------

class ErreurServeur extends Error {
  constructor(message, definitive, acces = false) { super(message); this.definitive = definitive; this.acces = acces; }
}

async function appeler(route, corps, surEtape = () => {}) {
  const resultat = await (android ? appelerIA : appelerServeur)(route, corps, surEtape);
  ajouterDepense(resultat.depense);
  return resultat;
}

async function appelerIA(route, corps, surEtape) {
  const local = await import('./ia-locale.js');
  const { cle, modeleDirect } = lireReglages();
  if (!cle) throw new ErreurServeur('Ajoute ta clé API dans les réglages.', true, true);
  try { return await local.appeler(route, corps, surEtape, { cle, modeleDirect }); } catch (e) {
    throw new ErreurServeur(local.message(e), true, local.cleRefusee(e));
  }
}

async function appelerServeur(route, corps, surEtape) {
  let verrou;
  try { verrou = await navigator.wakeLock?.request('screen'); } catch { /* l'écran pourra s'éteindre */ }
  try {
    const rep = await fetch(`api/${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Code-Acces': encodeURIComponent(lireReglages().code) },
      body: JSON.stringify(corps),
    });
    if (!rep.ok) {
      const d = await rep.json().catch(() => null);
      throw new ErreurServeur(d?.message ?? 'Le serveur ne répond pas correctement.', true, rep.status === 401);
    }
    const lecteur = rep.body.pipeThrough(new TextDecoderStream()).getReader();
    let reste = '';
    for (;;) {
      const { done, value } = await lecteur.read();
      if (done) break;
      const lignes = (reste + value).split('\n');
      reste = lignes.pop();
      for (const l of lignes) {
        const m = JSON.parse(l);
        if (m.type === 'etape') surEtape(m.texte);
        if (m.type === 'resultat') return m.resultat;
        if (m.type === 'erreur') throw new ErreurServeur(m.message, true);
      }
    }
    throw new Error('coupure');
  } catch (e) {
    if (e instanceof ErreurServeur) throw e;
    throw new ErreurServeur('Connexion perdue. Tes photos sont gardées : relance quand le réseau revient.', false);
  } finally {
    verrou?.release().catch(() => {});
  }
}

// ---------- Analyses en cours ----------

const enCours = new Map(); // id -> texte de l'étape

async function modifier(table, id, champs) {
  const v = await lire(table, id);
  if (!v) return; // supprimé pendant l'analyse
  Object.assign(v, champs);
  await ecrire(table, v);
}

async function analyser(table, id) {
  if (enCours.has(id)) return;
  enCours.set(id, 'Envoi des photos');
  const route = table === 'objets' ? 'estimer' : 'decrire';
  try {
    const v = await lire(table, id);
    // Le même numéro de demande sert tant que le serveur n'a pas répondu : un résultat déjà payé est récupéré.
    const demande = v.demande ?? crypto.randomUUID();
    await modifier(table, id, { demande, erreur: null });
    afficher(false);
    const photos = await Promise.all((v.photos ?? [v.photo]).map(cam.enBase64));
    const resultat = await appeler(route, { id: demande, photos, prix: v.prix ?? null, note: v.note ?? '' }, (t) => {
      enCours.set(id, t);
      document.querySelectorAll(`[data-etape="${id}"]`).forEach((el) => { el.textContent = t; });
    });
    await modifier(table, id, { resultat, demande: null, erreur: null });
  } catch (e) {
    await modifier(table, id, { erreur: e.message, ...(e.definitive && { demande: null }) });
  } finally {
    enCours.delete(id);
    afficher(false);
  }
}

// ---------- Écran caméra ----------

let mode = null;

const MESSAGES_CAMERA = {
  NotAllowedError: 'L’accès à la caméra est bloqué. Autorise-la dans les réglages du navigateur, ou importe une image.',
  NotFoundError: 'Aucune caméra trouvée. Importe une image.',
  NotReadableError: 'La caméra est utilisée par une autre application. Ferme-la, puis réessaie.',
  InsecureContext: 'La caméra ne marche qu’à une adresse en https. Importe une image en attendant.',
};

async function allumer() {
  $('pause').hidden = false;
  $('camera-message').hidden = true;
  $('etat').hidden = mode !== 'direct';
  $('torche').hidden = true;
  $('torche').setAttribute('aria-pressed', 'false');
  try {
    const info = await cam.demarrer($('video'));
    if (!info) return;
    $('torche').hidden = !info.torche;
    if (mode === 'direct') direct.demarrer();
  } catch (e) {
    $('camera-message').replaceChildren(
      h('p', {}, MESSAGES_CAMERA[e.name] ?? 'La caméra n’a pas démarré. Réessaie ou importe une image.'),
      h('button', { class: 'bouton secondaire', onclick: allumer }, 'Réessayer'));
    $('camera-message').hidden = false;
    $('etat').hidden = true;
  }
}

async function ecranCamera(m) {
  const change = mode !== m;
  mode = m;
  $('camera').hidden = false;
  $('direct-bas').hidden = $('etat').hidden = $('etiquettes').hidden = m !== 'direct';
  $('capture-bas').hidden = m !== 'capturer';
  if (m === 'direct') { dessinerVus(); dessinerDepense(); } else { direct.arreter(); dessinerVignette(); }
  if (m === 'direct' && android && !lireReglages().cle) return demanderCle();
  if (change || !cam.active()) await allumer();
}

function demanderCle() {
  $('camera-message').replaceChildren(
    h('p', {}, 'Pour voir les prix en direct, l’application a besoin de ta clé API Anthropic. À faire une seule fois.'),
    h('a', { class: 'bouton', href: '#reglages' }, 'Ajouter ma clé'));
  $('camera-message').hidden = false;
  $('etat').hidden = $('pause').hidden = true;
}

// ---------- Mode direct ----------

const VUS_MAX = 12;
let vus = [];       // objets repérés depuis l'ouverture, le plus récent d'abord
let affiches = [];  // objets étiquetés sur l'image actuelle

const direct = creerDirect({
  video: $('video'),
  cadre: document.querySelector('.cadre'),
  analyser: (d) => appeler('direct', { ...d, id: crypto.randomUUID(), note: vus.map((v) => v.nom).join(' ; ').slice(0, 500) }),
  peut: () => {
    const { plafond } = lireReglages();
    return depenseDuJour() >= plafond ? `Plafond de ${dollars(plafond)} atteint pour aujourd’hui. Change-le dans les réglages.` : null;
  },
  surEtat: (texte, actif = false) => {
    if ($('etat').textContent !== texte) $('etat').textContent = texte;
    $('etat').classList.toggle('actif', actif);
    dessinerPause();
  },
  surObjets: (objets, visibles) => {
    affiches = visibles ? objets : [];
    const noms = new Set(objets.map((o) => o.nom.toLowerCase()));
    vus = [...objets, ...vus.filter((v) => !noms.has(v.nom.toLowerCase()))].slice(0, VUS_MAX);
    dessinerEtiquettes();
    if (objets.length) { dessinerVus(); navigator.vibrate?.(15); }
  },
  surDeplacement: (visible, dx, dy) => {
    $('etiquettes').classList.toggle('perdues', !visible);
    $('etiquettes').style.transform = `translate(${(dx * 100).toFixed(1)}%, ${(dy * 100).toFixed(1)}%)`;
  },
  surErreur: (e) => {
    toast(e.message);
    if (e.acces) { direct.arreter(); $('etat').textContent = e.message; dessinerPause(); }
  },
});

/** Écarte les étiquettes qui se chevauchent et les garde dans l'image. */
function placer(objets) {
  const places = [];
  for (const o of objets) {
    let [x, y] = o.centre;
    x = Math.min(0.84, Math.max(0.16, x));
    y = Math.min(0.86, Math.max(0.16, y));
    for (let i = 0; i < 8 && places.some((p) => Math.abs(p.x - x) < 0.28 && Math.abs(p.y - y) < 0.2); i++) y = y > 0.7 ? 0.16 : y + 0.1;
    places.push({ o, x, y });
  }
  return places;
}

function dessinerEtiquettes() {
  const r = lireReglages();
  $('etiquettes').replaceChildren(...placer(affiches).map(({ o, x, y }) => {
    const c = rentabilite(o, o.prix_affiche, r);
    const b = h('button', { class: 'pose', onclick: () => ouvrirFiche(o) },
      etiquette(c, true), h('span', { class: 'pose-nom' }, o.nom, h('b', {}, `Vaut ${euros(c.revente)}`)));
    b.style.left = `${x * 100}%`;
    b.style.top = `${y * 100}%`;
    return b;
  }));
}

function dessinerVus() {
  const r = lireReglages();
  $('vus').replaceChildren(...(vus.length ? vus.map((o) => {
    const c = rentabilite(o, o.prix_affiche, r);
    return h('button', { class: `vu ${VERDICTS[c.verdict].classe}`, onclick: () => ouvrirFiche(o) },
      h('strong', {}, o.nom), h('span', {}, `Revente ${euros(o.prix_bas)} à ${euros(o.prix_haut)}`));
  }) : [h('p', {}, 'Vise un objet : les prix s’affichent tout seuls.')]));
}

function dessinerPause() {
  const t = direct.actif() ? 'Pause' : 'Reprendre';
  if ($('pause').textContent !== t) $('pause').textContent = t;
}
$('pause').addEventListener('click', () => {
  if (direct.actif()) { direct.arreter(); $('etat').textContent = 'En pause'; dessinerPause(); }
  else if (cam.active()) direct.demarrer(); else allumer();
});

/** Résumé d'une estimation rapide, sans recherche en ligne. */
function resume(o, prix) {
  const c = rentabilite(o, prix, lireReglages());
  return [
    h('p', { class: 'phrase' }, phrase(c, o)),
    regle(o, c, prix),
    h('p', { class: o.confiance === 'faible' ? 'confiance faible' : 'confiance' },
      h('strong', {}, `Confiance ${o.confiance}. `), o.conseil),
    h('p', { class: 'mention' }, 'Estimation rapide, sans recherche des ventes en ligne.'),
  ];
}

function ouvrirFiche(o) {
  const enregistrer = async (verifier) => {
    const { nom, conseil, confiance, prix_bas, prix_median, prix_haut } = o;
    const objet = {
      id: crypto.randomUUID(), date: Date.now(), photos: o.photos, prix: o.prix_affiche, statut: 'repere',
      note: `${nom}, ${prix_bas} à ${prix_haut} €`, rapide: { nom, conseil, confiance, prix_bas, prix_median, prix_haut },
    };
    try { await ecrire('objets', objet); } catch (e) { return erreurStockage(e); }
    navigator.storage?.persist?.();
    $('fiche').close();
    if (!verifier) return toast('Gardé dans Trouvailles');
    location.hash = `objet/${objet.id}`;
    analyser('objets', objet.id);
  };
  $('fiche').replaceChildren(
    h('div', { class: 'fiche-haut' }, h('h2', {}, o.nom),
      h('button', { class: 'rond bleu', 'aria-label': 'Fermer', onclick: () => $('fiche').close() }, icone('croix'))),
    ...resume(o, o.prix_affiche),
    h('div', { class: 'fiche-actions' },
      h('button', { class: 'bouton', onclick: () => enregistrer(true) }, 'Vérifier le prix en ligne'),
      h('button', { class: 'bouton secondaire', onclick: () => enregistrer(false) }, 'Garder')));
  $('fiche').showModal();
}
$('fiche').addEventListener('click', (e) => { if (e.target === $('fiche')) $('fiche').close(); });

// ---------- Mode photos ----------

async function dessinerVignette() {
  const [derniere] = await lister('photos');
  $('vers-photos').replaceChildren(derniere ? h('img', { src: urlDe(derniere.photo), alt: '' }) : icone('photo'));
}

async function ajouter(blob) {
  await ecrire('photos', { id: crypto.randomUUID(), date: Date.now(), photo: blob });
  dessinerVignette();
}

$('declencher').addEventListener('click', async () => {
  const blob = await cam.photographier($('video'));
  if (!blob) return toast('La caméra n’est pas prête.');
  $('eclair').getAnimations().forEach((a) => a.cancel());
  $('eclair').animate([{ opacity: 0.8 }, { opacity: 0 }], 180);
  navigator.vibrate?.(15);
  await ajouter(blob).catch(erreurStockage);
});

$('importer').addEventListener('change', async (e) => {
  const fichiers = [...e.target.files];
  e.target.value = '';
  for (const f of fichiers) {
    try { await ajouter(await cam.depuisFichier(f)); } catch { toast(`Image illisible : ${f.name}`); }
  }
  if (fichiers.length) location.hash = 'photos';
});

$('retourner').addEventListener('click', () => { direct.arreter(); cam.retourner(); allumer(); });
$('torche').addEventListener('click', async (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  try { await cam.torche(on); $('torche').setAttribute('aria-pressed', String(on)); } catch { toast('La lampe ne répond pas.'); }
});

async function estimerPhoto(photo) {
  const objet = { id: crypto.randomUUID(), date: Date.now(), photos: [photo], prix: null, note: '', statut: 'repere' };
  try { await ecrire('objets', objet); } catch (e) { return erreurStockage(e); }
  location.hash = `objet/${objet.id}`;
  analyser('objets', objet.id);
}

function erreurStockage(e) {
  console.error(e);
  toast(e?.name === 'QuotaExceededError' ? 'Plus de place sur l’appareil. Supprime des photos.' : 'Enregistrement impossible sur cet appareil.');
}

// ---------- Pages ----------

function entete(titre, retour, action) {
  return h('header', { class: 'entete' },
    retour && h('a', { class: 'rond bleu', href: retour, 'aria-label': 'Retour' }, icone('retour')),
    h('h1', {}, titre), action);
}

function attente(id) {
  return h('div', { class: 'attente', role: 'status' },
    h('span', { class: 'gommette-tourne', 'aria-hidden': 'true' }),
    h('p', {}, h('strong', { 'data-etape': id }, enCours.get(id)),
      h('span', {}, 'La recherche peut prendre quelques minutes. Tu peux continuer à chiner, le résultat sera dans Trouvailles.')));
}

function echec(v, table) {
  return h('div', { class: 'echec' },
    h('p', {}, v.erreur ?? 'L’analyse a été interrompue. Les photos sont gardées.'),
    h('button', { class: 'bouton', onclick: () => analyser(table, v.id) }, 'Relancer l’analyse'));
}

const boutonSupprimer = (table, id, question, retour) => h('button', {
  class: 'lien danger',
  onclick: async () => { if (confirm(question)) { await supprimer(table, id); location.replace(retour); } },
}, 'Supprimer');

async function pagePhotos() {
  const photos = await lister('photos');
  return [entete('Mes photos', '#capturer'), photos.length
    ? h('div', { class: 'mosaique' }, photos.map((p) => h('a', { href: `#photo/${p.id}` },
        h('img', { src: urlDe(p.photo), alt: p.resultat?.titre ?? `Photo du ${dateCourte(p.date)}`, loading: 'lazy' }))))
    : vide('Aucune photo pour l’instant.', 'Prendre une photo', '#capturer')];
}

const vide = (texte, action, lien) => h('div', { class: 'vide' }, h('p', {}, texte), h('a', { class: 'bouton', href: lien }, action));

const nomFichier = (p) => `chineur-${new Date(p.date).toISOString().slice(0, 19).replace(/\D/g, '-')}.jpg`;

async function pagePhoto(id) {
  const p = await lire('photos', id);
  if (!p) return [entete('Photo', '#photos'), vide('Cette photo n’existe plus.', 'Voir mes photos', '#photos')];
  const src = urlDe(p.photo), r = p.resultat;
  return [
    entete(r?.titre ?? dateCourte(p.date), '#photos'),
    h('img', { class: 'grande', src, alt: r?.description ?? 'Photo' }),
    enCours.has(id) ? h('p', { class: 'etape', role: 'status', 'data-etape': id }, enCours.get(id))
      : r ? h('div', { class: 'texte' }, h('p', {}, r.description),
          r.details.length > 0 && h('ul', {}, r.details.map((d) => h('li', {}, d))),
          r.texte_visible && h('blockquote', {}, r.texte_visible))
      : p.erreur || p.demande ? echec(p, 'photos')
      : h('button', { class: 'bouton large', onclick: () => analyser('photos', id) }, 'Décrire cette photo'),
    h('div', { class: 'actions' },
      h('button', { class: 'lien', onclick: () => estimerPhoto(p.photo) }, 'Estimer sa valeur'),
      android ? h('button', { class: 'lien', onclick: async () => toast(android.enregistrerPhoto(await cam.enBase64(p.photo), nomFichier(p)) ? 'Photo ajoutée à la galerie' : 'Enregistrement impossible') }, 'Ajouter à la galerie')
        : h('a', { class: 'lien', href: src, download: nomFichier(p) }, 'Télécharger'),
      boutonSupprimer('photos', id, 'Supprimer cette photo ?', '#photos')),
  ];
}

const VERDICTS = {
  acheter: { mot: 'Achète', classe: 'vert' },
  negocier: { mot: 'Négocie', classe: 'jaune' },
  passer: { mot: 'Passe', classe: 'orange' },
  'sans-prix': { mot: 'Au plus', classe: 'jaune' },
  inconnu: { mot: 'Pas de prix', classe: 'gris' },
};

/** L'étiquette fluo en étoile des marchés. */
function etiquette(c, petite) {
  const v = VERDICTS[c.verdict];
  const n = 18, pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n, r = i % 2 ? 43 : 50;
    pts.push(`${(50 + r * Math.sin(a)).toFixed(1)},${(50 - r * Math.cos(a)).toFixed(1)}`);
  }
  const montant = c.verdict === 'inconnu' ? '' : c.verdict === 'passer' ? '' : euros(c.achatMax);
  return h('div', { class: `etiquette ${v.classe}${petite ? ' petite' : ''}` },
    s('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, s('polygon', { points: pts.join(' ') })),
    h('p', {}, h('span', {}, v.mot), montant && (!petite || c.verdict === 'sans-prix') && h('b', {}, c.verdict === 'negocier' ? `à ${montant}` : c.verdict === 'acheter' ? `max ${montant}` : montant)));
}

function phrase(c, e) {
  switch (c.verdict) {
    case 'acheter': return `Bonne affaire : environ ${euros(c.benefice)} de bénéfice après les frais.`;
    case 'negocier': return `Il reste ${euros(c.benefice)} de bénéfice à ce prix. Vise ${euros(c.achatMax)} pour atteindre ta marge.`;
    case 'passer': return c.benefice == null || c.benefice > 0 ? 'La valeur est trop faible pour que la revente vaille le coup.'
      : c.benefice === 0 ? 'À ce prix, tu ne gagnes rien.' : `À ce prix, tu perdrais environ ${euros(-c.benefice)}.`;
    case 'sans-prix': return `Pour atteindre ta marge, ne dépasse pas ${euros(c.achatMax)}.`;
    default: return e.confiance_raison;
  }
}

function regle(e, c, prix) {
  const max = Math.max(e.prix_haut, prix ?? 0, c.achatMax, 1) * 1.05;
  const pc = (n) => `${(100 * n / max).toFixed(2)}%`;
  const styles = (el, st) => { Object.assign(el.style, st); return el; };
  return h('div', { class: 'regle' },
    h('div', { class: 'piste', 'aria-hidden': 'true' },
      styles(h('i', { class: 'zone' }), { left: pc(e.prix_bas), width: pc(e.prix_haut - e.prix_bas) }),
      styles(h('i', { class: 'repere median' }), { left: pc(e.prix_median) }),
      styles(h('i', { class: 'repere max' }), { left: pc(c.achatMax) }),
      prix != null && styles(h('i', { class: 'repere demande' }), { left: pc(prix) })),
    h('dl', {},
      h('div', { class: 'l-zone' }, h('dt', {}, 'Revente'), h('dd', {}, `${euros(e.prix_bas)} à ${euros(e.prix_haut)}`)),
      h('div', { class: 'l-median' }, h('dt', {}, 'Prix médian'), h('dd', {}, euros(e.prix_median))),
      h('div', { class: 'l-max' }, h('dt', {}, 'Achat au plus'), h('dd', {}, euros(c.achatMax))),
      prix != null && h('div', { class: 'l-demande' }, h('dt', {}, 'Demandé'), h('dd', {}, euros(prix)))));
}

const bloc = (titre, contenu) => h('section', { class: 'bloc' }, h('h2', {}, titre), contenu);
const puces = (titre, items) => items.length > 0 && bloc(titre, h('ul', {}, items.map((i) => h('li', {}, i))));

function champPrix(libelle, valeur, enregistrer) {
  const champ = h('input', { inputmode: 'decimal', autocomplete: 'off', placeholder: '?', value: valeur == null ? '' : String(valeur).replace('.', ',') });
  champ.addEventListener('change', async () => {
    const p = lirePrix(champ.value);
    if (champ.value.trim() && p == null) { toast('Écris le prix en chiffres, par exemple 12,50.'); return; }
    await enregistrer(p);
    afficher(false);
  });
  return h('label', { class: 'champ-prix sombre' }, libelle, h('span', {}, champ, ' €'));
}

function suivi(o) {
  const choix = [['repere', 'Repéré'], ['achete', 'Acheté'], ['vendu', 'Vendu']];
  const changer = async (statut) => {
    const paye = statut !== 'repere' && o.paye == null ? o.prix : o.paye;
    await modifier('objets', o.id, { statut, paye });
    afficher(false);
  };
  return bloc('Suivi', [
    h('div', { class: 'choix', role: 'group', 'aria-label': 'Statut' }, choix.map(([v, t]) =>
      h('button', { 'aria-pressed': String(o.statut === v), onclick: () => changer(v) }, t))),
    o.statut !== 'repere' && h('div', { class: 'ligne' },
      champPrix('Payé', o.paye, (paye) => modifier('objets', o.id, { paye })),
      o.statut === 'vendu' && champPrix('Reçu après frais', o.vendu, (vendu) => modifier('objets', o.id, { vendu }))),
  ].filter(Boolean));
}

function annonce(a) {
  const texte = `${a.titre}\n\n${a.description}`;
  return h('details', { class: 'bloc' }, h('summary', {}, 'Annonce prête à publier'),
    h('p', { class: 'annonce' }, texte),
    h('button', { class: 'bouton secondaire', onclick: async () => {
      try { if (android) android.copier(texte); else await navigator.clipboard.writeText(texte); toast('Annonce copiée'); } catch { toast('Copie impossible : sélectionne le texte.'); }
    } }, 'Copier l’annonce'));
}

function detailEstimation(o) {
  const e = o.resultat, c = rentabilite(e, o.prix, lireReglages());
  const chiffre = c.revente != null;
  return [
    h('div', { class: 'photo-verdict' }, h('img', { src: urlDe(o.photos[0]), alt: e.nom }), etiquette(c)),
    h('h1', { class: 'nom' }, e.nom),
    h('p', { class: 'sous-nom' }, [e.fabricant, e.epoque, `état ${e.etat}`].filter(Boolean).join(', ')),
    h('p', { class: 'phrase' }, phrase(c, e)),
    e.alertes.length > 0 && h('div', { class: 'alerte', role: 'note' }, e.alertes.map((a) => h('p', {}, a))),
    h('div', { class: 'ligne' }, champPrix('Prix demandé', o.prix, (prix) => modifier('objets', o.id, { prix }))),
    chiffre && regle(e, c, o.prix),
    chiffre && h('p', { class: `confiance ${e.confiance === 'faible' ? 'faible' : ''}` },
      h('strong', {}, `Confiance ${e.confiance}. `), e.confiance_raison,
      e.confiance === 'faible' && ' Le calcul part donc du bas de la fourchette.'),
    puces('À vérifier avant de payer', e.a_verifier),
    puces('Pour négocier', e.negociation),
    bloc('État', h('p', {}, e.etat_details)),
    chiffre && bloc('Revente', [
      h('p', {}, `Délai probable : ${e.delai_vente}`), h('ul', {}, e.ou_vendre.map((v) => h('li', {}, v)))]),
    chiffre && bloc('D’où vient ce prix', e.sources.length
      ? h('ul', { class: 'sources' }, e.sources.map((so) => h('li', {},
          h('a', { href: so.url, target: '_blank', rel: 'noopener noreferrer' }, so.titre),
          so.prix != null && h('span', {}, `${euros(so.prix)}${so.type === 'vendu' ? ', vendu' : so.type === 'annonce' ? ', en annonce' : ''}`))))
      : h('p', {}, 'Aucune vente comparable trouvée en ligne. Ce prix vient des connaissances générales de l’IA : prends-le avec prudence.')),
    annonce(e.annonce),
  ];
}

async function pageObjet(id) {
  const o = await lire('objets', id);
  if (!o) return [entete('Objet', '#trouvailles'), vide('Cet objet n’existe plus.', 'Voir mes trouvailles', '#trouvailles')];
  const fait = o.resultat && !enCours.has(id);
  const changerPrix = (prix) => modifier('objets', id, { prix });
  return [
    h('div', { class: 'entete' }, h('a', { class: 'rond bleu', href: '#trouvailles', 'aria-label': 'Retour' }, icone('retour')),
      h('span', { class: 'entete-titre' }, `Repéré le ${dateCourte(o.date)}`)),
    ...(fait ? detailEstimation(o) : [
      h('div', { class: 'photo-verdict' }, h('img', { src: urlDe(o.photos[0]), alt: 'Objet à estimer' })),
      o.rapide && h('h1', { class: 'nom plein' }, o.rapide.nom),
      enCours.has(id) ? attente(id)
        : o.erreur || o.demande || !o.rapide ? echec(o, 'objets')
        : h('button', { class: 'bouton large espace', onclick: () => analyser('objets', id) }, 'Vérifier le prix en ligne'),
      ...(o.rapide ? [h('div', { class: 'ligne' }, champPrix('Prix demandé', o.prix, changerPrix)), ...resume(o.rapide, o.prix)] : [])]),
    suivi(o),
    h('div', { class: 'actions' },
      h('a', { class: 'lien', href: '#direct' }, 'Retour au direct'),
      boutonSupprimer('objets', id, 'Supprimer cet objet et ses photos ?', '#trouvailles')),
  ];
}

async function pageTrouvailles() {
  const objets = await lister('objets'), r = lireReglages(), b = bilan(objets);
  const reglages = h('a', { class: 'rond bleu', href: '#reglages', 'aria-label': 'Réglages' }, icone('reglages'));
  if (!objets.length) return [entete('Trouvailles', null, reglages),
    vide('Vise un objet en direct, touche son prix, puis garde-le : il arrivera ici.', 'Ouvrir le direct', '#direct')];
  const statuts = { repere: 'Repéré', achete: 'Acheté', vendu: 'Vendu' };
  return [entete('Trouvailles', null, reglages),
    h('p', { class: 'bilan' }, 'Bénéfice des ventes : ', h('strong', {}, euros(b.gagne)), h('br'), 'Encore en stock : ', h('strong', {}, euros(b.investi))),
    h('ul', { class: 'objets' }, objets.map((o) => {
      const e = o.resultat ?? o.rapide, c = e && rentabilite(e, o.prix, r);
      return h('li', {}, h('a', { href: `#objet/${o.id}` },
        h('img', { src: urlDe(o.photos[0]), alt: '' }),
        h('span', { class: 'objet-texte' },
          h('strong', {}, e?.nom ?? 'Objet à estimer'),
          h('span', enCours.has(o.id) ? { 'data-etape': o.id } : {},
            e && !enCours.has(o.id) ? `${statuts[o.statut]}${c.revente != null ? `, revente vers ${euros(c.revente)}` : ''}`
              : enCours.get(o.id) ?? 'Analyse à relancer')),
        c && o.statut === 'repere' && etiquette(c, true)));
    }))];
}

const MODELES = [
  ['claude-opus-5-6', 'Opus, le plus précis'],
  ['claude-sonnet-5-6', 'Sonnet, deux fois moins cher'],
  ['claude-haiku-5-5', 'Haiku, le moins cher, moins précis'],
];

function pageReglages() {
  const r = lireReglages();
  const champ = (nom, libelle, aide, type = 'number') => h('label', { class: 'reglage' }, h('span', {}, libelle),
    h('input', { name: nom, type, value: r[nom], ...(type === 'number' && { min: 0, max: nom === 'frais' ? 90 : 1000, step: 'any', required: true, inputmode: 'decimal' }), ...(type === 'password' && { autocomplete: 'off' }) }),
    h('small', {}, aide));
  return [entete('Réglages', '#trouvailles'),
    h('form', { onsubmit: (ev) => {
      ev.preventDefault();
      const d = new FormData(ev.target);
      localStorage.setItem('reglages', JSON.stringify({ marge: +d.get('marge'), frais: +d.get('frais'), fixes: +d.get('fixes'), plafond: +d.get('plafond'),
        code: d.get('code')?.trim() ?? '', cle: d.get('cle')?.trim() ?? '', modeleDirect: d.get('modeleDirect') ?? r.modeleDirect }));
      toast('Réglages enregistrés');
      location.hash = 'direct';
    } },
      android ? champ('cle', 'Clé API Anthropic', 'Elle commence par sk-ant et se crée sur platform.claude.com. Elle reste sur ce téléphone et n’est envoyée qu’à Anthropic.', 'password')
        : champ('code', 'Code d’accès', 'Celui défini sur ton serveur (CODE_ACCES).', 'password'),
      champ('marge', 'Marge visée (%)', 'Bénéfice souhaité par rapport au prix d’achat. À 50 %, un objet payé 10 € doit rapporter 5 €.'),
      champ('frais', 'Frais de vente (%)', 'Commission de la plateforme et du paiement. Mets 0 pour une vente en main propre.'),
      champ('fixes', 'Frais fixes par vente (€)', 'Emballage, envoi à ta charge, essence.'),
      champ('plafond', 'Plafond de dépense du direct par jour ($)', 'Le direct s’arrête à ce montant, calculé par l’application. Fixe aussi une limite sur ton compte Anthropic.'),
      android && h('label', { class: 'reglage' }, h('span', {}, 'IA du direct'),
        h('select', { name: 'modeleDirect' }, MODELES.map(([v, t]) => h('option', { value: v, selected: r.modeleDirect === v }, t))),
        h('small', {}, 'Les vérifications en ligne utilisent toujours Opus.')),
      h('p', { class: 'mention' }, 'En direct, l’application envoie une image à Anthropic chaque fois que la vue change et se stabilise. Le reste de la vidéo ne quitte pas le téléphone.'),
      h('button', { class: 'bouton large' }, 'Enregistrer les réglages'))];
}

// ---------- Navigation ----------

const PAGES = { photos: pagePhotos, photo: pagePhoto, objet: pageObjet, trouvailles: pageTrouvailles, reglages: pageReglages };
const ONGLET = { capturer: 'capturer', photos: 'capturer', photo: 'capturer', direct: 'direct', objet: 'trouvailles', trouvailles: 'trouvailles', reglages: 'trouvailles' };
let rendu = 0;

async function afficher(nouvelle = true) {
  let [nom, id] = location.hash.slice(1).split('/');
  if (!ONGLET[nom]) nom = 'direct';
  // Un rafraîchissement ne doit ni relancer la caméra ni vider un formulaire en cours de saisie.
  if (!nouvelle && !['objet', 'photo', 'trouvailles'].includes(nom)) return;
  const moi = ++rendu;
  document.querySelectorAll('#nav a').forEach((a) => {
    if (a.hash === `#${ONGLET[nom]}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (nom === 'capturer' || nom === 'direct') {
    $('page').hidden = true;
    $('page').replaceChildren();
    libererUrls();
    return ecranCamera(nom);
  }
  direct.arreter();
  cam.arreter();
  mode = null;
  $('camera').hidden = true;
  const anciennes = urls;
  urls = [];
  let contenu;
  try { contenu = await PAGES[nom](id); } catch (e) { erreurStockage(e); contenu = [entete('Erreur', '#direct')]; }
  if (moi !== rendu) return;
  $('page').replaceChildren(...contenu.filter(Boolean));
  $('page').hidden = false;
  anciennes.forEach((u) => URL.revokeObjectURL(u));
  if (nouvelle) { $('page').scrollTop = 0; $('page').focus({ preventScroll: true }); }
}

addEventListener('hashchange', () => afficher());
document.addEventListener('visibilitychange', () => {
  if (!mode) return;
  if (document.hidden) { direct.arreter(); cam.arreter(); }
  else if (!(mode === 'direct' && android && !lireReglages().cle)) allumer();
});

if (!android) navigator.serviceWorker?.register('sw.js').catch(() => {});
afficher();
