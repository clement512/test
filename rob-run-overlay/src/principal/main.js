// Perpète : overlay non officiel pour ROB RUN.
// Le programme ne lit ni la mémoire ni le réseau du jeu, ne modifie aucun de ses fichiers et n'envoie aucune touche.
// Il affiche deux fenêtres ordinaires et réagit à cinq raccourcis clavier. Si le joueur active le suivi automatique,
// il regarde aussi l'écran (regard.js) et lit le journal que le jeu écrit sur le disque (suiveur.js).
import {
  app, BrowserWindow, desktopCapturer, dialog, globalShortcut, ipcMain, Menu, nativeImage, powerMonitor, protocol, screen, session, shell, Tray,
} from 'electron';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { creerRegard } from './regard.js';
import { creerStockage } from './stockage.js';
import { creerSuiveur, dossiersDuJeu } from './suiveur.js';
import { creerSuivi } from './suivi.js';
import { servir } from './protocole.js';
import { annulable, assainir, reduire, reprendre, visible } from '../moteur/etat.js';
import { cadre, endroitsCaches } from '../moteur/lecture.js';
import { accrocher, centrer, degager, placer, taillePhysique } from '../moteur/placement.js';
import { MINUTE, REAPPARITION, VILLE } from '../donnees/regles.js';
import { SOURCES } from '../donnees/sources.js';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.join(ICI, '..');
const ORIGINE = 'app://perpete';
const LARGEUR_HUD = 300;

app.setName('Perpète');
app.setAppUserModelId('perpete.overlay');
app.setPath('userData', process.env.PERPETE_DONNEES || path.join(app.getPath('appData'), 'Perpete'));

const stockage = creerStockage(app.getPath('userData'));
const lecture = stockage.lire();
let etat = reprendre(assainir(lecture.donnees), Date.now());

// Sans accélération matérielle, l'overlay ne prend rien à la carte graphique pendant la partie.
if (!etat.reglages.accelerationMaterielle) app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let hud = null;
let panneau = null;
let icone = null;
let hudVisible = true;
let hauteurHud = 200;
let deplacement = false;
let raccourcisEnPause = false;
let raccourcisEnEchec = [];
let erreurSauvegarde = null;
let enSortie = false;
let passe = [];
let dernierDedans = null;
let sauvegardePrevue = null;

// --- État ---

function sauver() {
  clearTimeout(sauvegardePrevue);
  sauvegardePrevue = null;
  const erreur = stockage.ecrire({ ...etat, vuA: Date.now() });
  if (erreur !== erreurSauvegarde) {
    erreurSauvegarde = erreur;
    diffuser();
  }
}

function sauverBientot() {
  if (!sauvegardePrevue) sauvegardePrevue = setTimeout(sauver, 400);
}

function infos() {
  const principal = screen.getPrimaryDisplay().id;
  return {
    version: app.getVersion(),
    raccourcisEnEchec,
    peutAnnuler: passe.length > 0,
    hudVisible,
    deplacement,
    erreurSauvegarde,
    reprise: lecture.origine === 'precedent',
    ecrans: screen.getAllDisplays().map((d, i) => ({ id: d.id, nom: `Écran ${i + 1} (${d.size.width} × ${d.size.height})`, principal: d.id === principal })),
    suivi: infosSuivi(),
  };
}

function envoyer(fenetre, ...message) {
  if (fenetre && !fenetre.isDestroyed()) fenetre.webContents.send(...message);
}

function diffuser() {
  const i = infos();
  for (const f of [hud, panneau]) envoyer(f, 'etat', etat, i);
}

/** Des lectures à la suite, comme celles du bureau de blanchiment, s'annulent d'un seul coup. */
const EN_SERIE = new Set(['suivi/bureau', 'suivi/billets']);

/** seul : l'action vient du suivi automatique. Elle ne s'annule que si elle a changé quelque chose de visible. */
function agir(action, seul = false) {
  const avant = etat;
  const apres = reduire(etat, action, Date.now());
  if (apres === avant) return;
  etat = apres;
  const serie = seul && EN_SERIE.has(action.type) ? action.type : null;
  // Une fois la partie commencée, « Revenir en arrière » ne ramène pas à l'écran d'accueil.
  if (!avant.pret) passe = [];
  else if (annulable(action.type) && (!seul || visible(avant, apres)) && !(serie && passe.at(-1)?.serie === serie)) {
    passe = [...passe, { serie, etat: { ...avant, reglages: null, suivi: null } }].slice(-30);
  }
  apresChangement(avant);
}

function annuler() {
  const precedent = passe.at(-1);
  if (!precedent) return;
  const avant = etat;
  passe = passe.slice(0, -1);
  // On garde ce que le suivi a vu : sinon il recompterait aussitôt ce que le joueur vient de retirer.
  etat = { ...precedent.etat, reglages: etat.reglages, suivi: etat.suivi };
  apresChangement(avant);
}

function apresChangement(avant) {
  const r = etat.reglages;
  const a = avant.reglages;
  if (r !== a) {
    if (JSON.stringify(r.raccourcis) !== JSON.stringify(a.raccourcis)) appliquerRaccourcis();
    if (r.suivi.journal !== a.suivi.journal || r.suivi.dossier !== a.suivi.dossier) suiveur.oublier();
    if (!a.suivi.ecran && !a.suivi.journal) suivi.recommencer();
    if (r.fenetreNormale !== a.fenetreNormale) recreerPanneau();
    if (!deplacement) poserHud();
  }
  diffuser();
  if (etat.pret !== avant.pret) montrerHud();
  sauverBientot();
}

// --- Suivi automatique ---

const suivi = creerSuivi({ lireEtat: () => etat, agir: (action) => agir(action, true) });

const suiveur = creerSuiveur({
  async dossiers() {
    if (process.env.PERPETE_JOURNAL) return [process.env.PERPETE_JOURNAL];
    const { dossier } = etat.reglages.suivi;
    return dossier ? [dossier] : dossiersDuJeu(path.join(app.getPath('home'), 'AppData', 'LocalLow'));
  },
  surMessages(messages, avant) {
    suivi.surMessages(messages, avant);
    montrerSuivi();
  },
});

/**
 * Une image de l'écran. ou : numéro d'écran, ou point { x, y } de la souris.
 * En 4K, une image deux fois plus petite se lit aussi bien, en quatre fois moins de calcul. entiere : pour la garder.
 */
async function capturer(ou, entiere = false) {
  const ecrans = screen.getAllDisplays();
  const e = ecrans.find((d) => d.id === ou) ?? (typeof ou === 'object' ? screen.getDisplayNearestPoint(ou) : ecranDuJeu());
  const { width, height } = taillePhysique(e);
  const pas = height > 1900 && !entiere ? 2 : 1;
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: width / pas, height: height / pas } });
  const image = (sources.find((s) => s.display_id === String(e.id)) ?? sources[ecrans.indexOf(e)] ?? sources[0])?.thumbnail;
  if (!image || image.isEmpty()) return null;
  const { width: l, height: h } = image.getSize();
  return { l, h, d: image.toBitmap(), ecran: e.id, png: () => image.toPNG() };
}

/** Le panneau est ouvert devant le jeu : il n'y a rien à lire. */
const panneauDevant = () => panneauVisible() && !etat.reglages.fenetreNormale;

const regard = creerRegard({
  titres: async () => (await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 0, height: 0 } })).map((s) => s.name),
  souris: () => screen.getCursorScreenPoint(),
  capturer,
  cache: panneauDevant,
  enVille: () => Boolean(etat.ville.debut),
  vivant: () => etat.reglages.suivi.journal && Date.now() - (suiveur.infos().ecrit ?? 0) < 30_000,
  surLecture(lu, t) {
    const vite = suivi.surLecture(lu, t);
    montrerSuivi();
    return vite;
  },
});

/** Ce que l'affichage en jeu empêche de lire sur l'écran du jeu. */
function endroitsSousLAffichage() {
  if (!etat.reglages.suivi.ecran || !hudVisible || !hud || hud.isDestroyed()) return [];
  const c = hud.getBounds();
  const e = screen.getDisplayMatching(c);
  const { ecran } = regard.infos();
  if (ecran !== null && ecran !== e.id) return [];
  const [x, y, f] = [c.x - e.bounds.x, c.y - e.bounds.y, e.scaleFactor];
  const { width: l, height: h } = taillePhysique(e);
  return endroitsCaches({ x0: x * f, y0: y * f, x1: (x + c.width) * f, y1: (y + c.height) * f }, l, h);
}

let derniereImage = null; // demandée par le joueur

function infosSuivi() {
  const { ecran, journal } = etat.reglages.suivi;
  const vu = regard.infos();
  const j = suiveur.infos();
  return {
    ...suivi.infos(),
    ouvert: vu.ouvert,
    pause: panneauDevant(),
    ecran: ecran ? { statut: vu.statut, devant: vu.devant, lu: vu.lu } : null,
    journal: journal ? { fichier: j.fichier, ecrit: j.ecrit } : null,
    caches: endroitsSousLAffichage(),
    image: derniereImage,
  };
}

let suiviMontre = '';
/** Prévient l'interface quand le suivi a du nouveau, sans la redessiner pour rien. */
function montrerSuivi() {
  const { ecran, journal, ...reste } = infosSuivi();
  const cle = JSON.stringify([ecran?.statut, ecran?.devant, journal?.fichier, reste]);
  if (cle === suiviMontre && !panneauVisible()) return;
  suiviMontre = cle;
  diffuser();
}

let enMarche = false;
function suivre(seconde) {
  const { ecran, journal } = etat.reglages.suivi;
  if (!etat.pret || !(ecran || journal)) return;
  const { regarde, fichier } = suiveur.infos();
  if (journal && (!regarde || fichier || seconde % 5 === 0)) suiveur.tic();
  const { ouvert, statut } = regard.infos();
  suivi.battre(ouvert);
  // Une fois par partie, dire que ça marche : sinon on ne le découvre qu'à la première vente.
  if (!enMarche && statut === 'lu') suivi.annoncer('Suivi automatique en marche');
  enMarche = ouvert && (enMarche || statut === 'lu');
  montrerSuivi();
}

// --- Fenêtres ---

const webPreferences = {
  preload: path.join(ICI, 'preload.cjs'),
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  spellcheck: false,
  backgroundThrottling: false,
  devTools: !app.isPackaged,
};

function ecranDuJeu() {
  return screen.getAllDisplays().find((d) => d.id === etat.reglages.ecran) || screen.getPrimaryDisplay();
}

/** Le panneau s'ouvre devant le jeu. En fenêtre normale, il va sur le deuxième écran, s'il y en a un. */
function ecranDuPanneau() {
  const principal = screen.getPrimaryDisplay().id;
  const second = etat.reglages.fenetreNormale && screen.getAllDisplays().find((d) => d.id !== principal);
  return second || ecranDuJeu();
}

const panneauVisible = () => Boolean(panneau && !panneau.isDestroyed() && panneau.isVisible());

const auDessus = (f) => {
  f.setAlwaysOnTop(true, 'screen-saver');
  f.moveTop();
};

/** Ordre des fenêtres : le jeu, l'affichage, puis le panneau (sauf quand on déplace l'affichage). */
function remonter() {
  if (hud?.isVisible()) auDessus(hud);
  if (panneauDevant() && !deplacement) auDessus(panneau);
}

/** Sur un petit écran, décale le panneau pour que l'affichage en jeu reste lisible à côté. */
function ecarterPanneau() {
  if (!panneau || panneau.isDestroyed() || !hud?.isVisible()) return;
  const cadre = panneau.getBounds();
  const { x } = degager(cadre, hud.getBounds(), screen.getDisplayMatching(cadre).workArea);
  if (x !== cadre.x) panneau.setPosition(x, cadre.y);
}

function creerHud() {
  hud = new BrowserWindow({
    ...placer(etat.reglages, tailleHud(), ecranDuJeu().bounds),
    title: 'Perpète, affichage en jeu',
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences,
  });
  auDessus(hud);
  // Tous les clics traversent l'affichage et arrivent au jeu.
  hud.setIgnoreMouseEvents(true);
  hud.loadURL(`${ORIGINE}/ui/hud.html`);
  hud.webContents.on('render-process-gone', () => { if (!enSortie) hud.reload(); });
  let attente = null;
  hud.on('move', () => {
    if (!deplacement) return;
    clearTimeout(attente);
    attente = setTimeout(() => {
      if (!deplacement || hud.isDestroyed()) return;
      const cadre = hud.getBounds();
      const ecran = screen.getDisplayMatching(cadre);
      agir({ type: 'reglages/maj', valeurs: { ...accrocher(cadre, ecran.bounds), ecran: ecran.id } });
    }, 150);
  });
}

const tailleHud = () => ({ width: Math.round(LARGEUR_HUD * etat.reglages.taille), height: hauteurHud });

function poserHud() {
  if (!hud || hud.isDestroyed()) return;
  hud.setBounds(placer(etat.reglages, tailleHud(), ecranDuJeu().bounds));
}

function montrerHud() {
  if (!hud || hud.isDestroyed()) return;
  const visible = hudVisible && etat.pret;
  if (visible) {
    hud.showInactive();
    ecarterPanneau();
    remonter();
  } else hud.hide();
  envoyer(hud, 'appel', 'visible', visible);
}

function deplacerHud(actif) {
  if (!hud || actif === deplacement) return;
  deplacement = actif;
  if (actif) hudVisible = true;
  hud.setIgnoreMouseEvents(!actif);
  montrerHud();
  if (!actif) {
    poserHud();
    if (panneauVisible()) panneau.focus();
  }
  diffuser();
}

function creerPanneau(onglet = 'plan') {
  const normale = etat.reglages.fenetreNormale;
  panneau = new BrowserWindow({
    ...centrer({ width: 940, height: 680 }, ecranDuPanneau().workArea),
    title: 'Perpète',
    icon: path.join(RACINE, 'ui', 'icone.png'),
    frame: normale,
    backgroundColor: '#1E2B27',
    resizable: true,
    minWidth: 720,
    minHeight: 460,
    minimizable: normale,
    maximizable: normale,
    fullscreenable: false,
    skipTaskbar: !normale,
    alwaysOnTop: !normale,
    show: false,
    webPreferences,
  });
  if (!normale) panneau.setAlwaysOnTop(true, 'screen-saver');
  panneau.loadURL(`${ORIGINE}/ui/panneau.html#${onglet}`);
  panneau.webContents.on('render-process-gone', () => { if (!enSortie) panneau.reload(); });
  // Fermer la fenêtre ne quitte pas : l'affichage en jeu et les minuteurs continuent.
  panneau.on('close', (e) => {
    if (enSortie) return;
    e.preventDefault();
    fermerPanneau();
  });
  panneau.on('hide', () => reprendreRaccourcis());
}

function recreerPanneau() {
  const visible = panneau?.isVisible();
  if (panneau && !panneau.isDestroyed()) panneau.destroy();
  creerPanneau('reglages');
  if (visible) panneau.once('ready-to-show', () => ouvrirPanneau());
}

function ouvrirPanneau(onglet = null) {
  if (!panneau || panneau.isDestroyed()) creerPanneau();
  if (onglet) envoyer(panneau, 'appel', 'onglet', onglet);
  if (panneau.isMinimized()) panneau.restore();
  if (!panneau.isVisible()) ecarterPanneau();
  panneau.show();
  remonter();
  panneau.focus();
}

function fermerPanneau() {
  if (!panneau || panneau.isDestroyed()) return;
  deplacerHud(false);
  // blur() rend le clavier à la fenêtre située juste derrière. Sans la première ligne, ce serait
  // l'affichage en jeu ou la barre des tâches, et il faudrait cliquer dans le jeu pour reprendre la partie.
  panneau.setAlwaysOnTop(false);
  panneau.blur();
  panneau.hide();
}

function basculerPanneau() {
  if (panneau?.isVisible() && (panneau.isFocused() || !etat.reglages.fenetreNormale)) fermerPanneau();
  else ouvrirPanneau();
}

// --- Raccourcis ---

const COMMANDES = {
  affichage() {
    if (!etat.pret) return ouvrirPanneau();
    hudVisible = !hudVisible;
    if (!hudVisible && !etat.reglages.fenetreNormale) fermerPanneau();
    montrerHud();
    diffuser();
    return undefined;
  },
  braquage: () => { agir({ type: 'circuit/fini' }); jouer('valide'); },
  panneau: basculerPanneau,
  ville: () => { agir({ type: 'ville/basculer' }); jouer('valide'); },
  butin: () => ouvrirPanneau('butin'),
};

function appliquerRaccourcis() {
  globalShortcut.unregisterAll();
  raccourcisEnEchec = [];
  if (raccourcisEnPause) return;
  for (const [nom, touche] of Object.entries(etat.reglages.raccourcis)) {
    if (!touche) continue;
    let ok = false;
    try {
      ok = globalShortcut.register(touche, COMMANDES[nom]);
    } catch { /* touche refusée par le système */ }
    if (!ok) raccourcisEnEchec.push(nom);
  }
}

function reprendreRaccourcis() {
  if (!raccourcisEnPause) return;
  raccourcisEnPause = false;
  appliquerRaccourcis();
  diffuser();
}

// --- Horloge et sons ---

function jouer(son) {
  if (etat.reglages.son) envoyer(hud, 'appel', 'son', { son, volume: etat.reglages.volume });
}

const SEUILS_VILLE = [[VILLE.alerteVente, 'alerte'], [VILLE.alerteSortie, 'urgent'], [VILLE.duree - MINUTE, 'urgent']];
let derniereEcriture = Date.now();

function battre() {
  const t = Date.now();
  const courante = etat.circuit.etapes[etat.circuit.index];
  for (const m of etat.minuteurs) {
    if (m.fin > t) continue;
    if (!m.sonne) {
      agir({ type: 'minuteur/sonne', id: m.id });
      if (m.type !== 'cible') jouer('pret');
      else if (m.cible === courante) jouer('discret');
    } else if (m.type === 'cible' && t > m.fin + REAPPARITION.report * REAPPARITION.reportsMax) {
      // Passé ce délai, le bâtiment est plein à coup sûr : plus besoin de le suivre.
      etat = reduire(etat, { type: 'minuteur/retirer', id: m.id }, t);
      diffuser();
    }
  }
  if (etat.ville.debut) {
    const dedans = t - etat.ville.debut;
    if (dernierDedans !== null) for (const [seuil, son] of SEUILS_VILLE) if (dernierDedans < seuil && dedans >= seuil) jouer(son);
    dernierDedans = dedans;
  } else dernierDedans = null;

  suivre(Math.floor(t / 1000));

  if (t - derniereEcriture > MINUTE) {
    derniereEcriture = t;
    sauver();
    etat = { ...etat, vuA: t };
  }
  // Certains jeux se remettent au premier plan : on repasse devant, sans prendre la main.
  if (Math.floor(t / 1000) % 3 === 0) remonter();
}

// --- Messages venus de l'interface ---

const venantDeNous = (e) => {
  try {
    return new URL(e.senderFrame.url).protocol === 'app:';
  } catch {
    return false;
  }
};

async function enregistrer(texte, options, message) {
  const { canceled, filePath } = await dialog.showSaveDialog(panneau, options);
  if (canceled || !filePath) return null;
  try {
    await writeFile(filePath, texte, 'utf8');
    return { ok: true, message };
  } catch {
    return { ok: false, message: 'Écriture impossible dans ce dossier. Choisis-en un autre.' };
  }
}

const DEMANDES = {
  'panneau/fermer': () => fermerPanneau(),
  'hud/hauteur'(h) {
    if (typeof h !== 'number' || !Number.isFinite(h)) return;
    hauteurHud = Math.min(1200, Math.max(20, Math.ceil(h)));
    if (!deplacement) poserHud();
    else hud.setSize(tailleHud().width, hauteurHud);
  },
  'hud/deplacer': (actif) => deplacerHud(actif === true),
  /** Sous la mini-carte : le seul endroit où l'affichage ne cache ni le sac, ni la carte, ni les barres du jeu. */
  'hud/degager'() {
    const e = ecranDuJeu();
    const { width: l, height: h } = taillePhysique(e);
    agir({ type: 'reglages/maj', valeurs: { coin: 'haut-gauche', dx: 16, dy: Math.round((240 * cadre(l, h).s) / e.scaleFactor) } });
  },
  'raccourcis/pause'(actif) {
    if (actif !== true) return reprendreRaccourcis();
    raccourcisEnPause = true;
    globalShortcut.unregisterAll();
    return undefined;
  },
  'suivi/repondre'(oui) { suivi.repondre(oui === true); diffuser(); },
  async 'suivi/dossier'() {
    const { canceled, filePaths } = await dialog.showOpenDialog(panneau, { title: 'Dossier où ROB RUN écrit Player.log', properties: ['openDirectory'] });
    if (!canceled && filePaths[0]) agir({ type: 'reglages/maj', valeurs: { suivi: { dossier: filePaths[0] } } });
  },
  async 'suivi/extrait'() {
    const texte = await suiveur.extraire([os.userInfo().username, os.hostname()]);
    if (!texte) return { ok: false, message: 'Je ne trouve pas Player.log. Lance ROB RUN une fois, ou choisis son dossier.' };
    return enregistrer(texte, { title: 'Enregistrer un extrait du journal', defaultPath: 'rob-run-journal.txt', filters: [{ name: 'Texte', extensions: ['txt'] }] }, 'Extrait enregistré. Relis-le avant de le partager : un pseudo peut y rester.');
  },
  /** Le joueur a dix secondes pour montrer ce que je ne lis pas. */
  async 'suivi/image'() {
    if (!etat.reglages.fenetreNormale) fermerPanneau();
    suivi.annoncer('Image dans 10 s : montre ce que je ne lis pas', 10_000);
    montrerSuivi();
    await new Promise((r) => { setTimeout(r, 10_000); });
    try {
      const image = await regard.photographier();
      const dossier = path.join(stockage.dossier, 'images');
      await mkdir(dossier, { recursive: true });
      const fichier = path.join(dossier, `ecran-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.png`);
      await writeFile(fichier, image.png());
      derniereImage = fichier;
      suivi.annoncer('Image enregistrée');
    } catch {
      suivi.annoncer('Image impossible : l’écran ne se laisse pas lire');
    }
    montrerSuivi();
  },
  'suivi/images': () => { if (derniereImage) shell.showItemInFolder(derniereImage); },
  annuler: () => annuler(),
  son: () => jouer('pret'),
  source: (i) => { if (Number.isInteger(i) && SOURCES[i]) shell.openExternal(SOURCES[i].url); },
  dossier: () => shell.openPath(stockage.dossier),
  relancer() {
    app.relaunch();
    app.quit();
  },
  quitter: () => app.quit(),
  exporter: () => enregistrer(JSON.stringify(etat, null, 2), {
    title: 'Enregistrer une copie', defaultPath: 'perpete-sauvegarde.json', filters: [{ name: 'Sauvegarde Perpète', extensions: ['json'] }],
  }, 'Copie enregistrée.'),
  async importer() {
    const { canceled, filePaths } = await dialog.showOpenDialog(panneau, {
      title: 'Reprendre une copie', properties: ['openFile'], filters: [{ name: 'Sauvegarde Perpète', extensions: ['json'] }],
    });
    if (canceled || !filePaths[0]) return null;
    try {
      const lu = JSON.parse(await readFile(filePaths[0], 'utf8'));
      if (!lu || typeof lu !== 'object' || !lu.version || !lu.profil) throw new Error('format');
      const reglages = etat.reglages;
      agir({ type: 'etat/remplacer', etat: { ...lu, reglages } });
      return { ok: true, message: 'Copie reprise.' };
    } catch {
      return { ok: false, message: 'Ce fichier n’est pas une sauvegarde Perpète.' };
    }
  },
};

ipcMain.handle('lire', (e) => (venantDeNous(e) ? { etat, infos: infos() } : null));
ipcMain.on('agir', (e, action) => {
  if (!venantDeNous(e) || !action || typeof action !== 'object') return;
  suivi.surActionDuJoueur(action);
  agir(action);
});
ipcMain.handle('commander', (e, nom, valeur) => (venantDeNous(e) && Object.hasOwn(DEMANDES, nom) ? DEMANDES[nom](valeur) : null));

// --- Démarrage ---

function creerIcone() {
  icone = new Tray(nativeImage.createFromPath(path.join(RACINE, 'ui', 'icone-32.png')));
  icone.setToolTip('Perpète');
  icone.setContextMenu(Menu.buildFromTemplate([
    { label: 'Ouvrir le panneau', click: () => ouvrirPanneau() },
    { label: 'Afficher ou masquer l’overlay', click: () => COMMANDES.affichage() },
    { type: 'separator' },
    { label: 'Quitter Perpète', click: () => app.quit() },
  ]));
  icone.on('click', () => ouvrirPanneau());
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => ouvrirPanneau());
  app.on('window-all-closed', () => { /* l'icône près de l'horloge garde l'application ouverte */ });
  app.on('before-quit', () => { enSortie = true; });
  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    stockage.ecrire({ ...etat, vuA: Date.now() });
  });
  app.on('web-contents-created', (_e, contenu) => {
    contenu.setWindowOpenHandler(() => ({ action: 'deny' }));
    contenu.on('will-navigate', (e) => e.preventDefault());
    contenu.on('will-attach-webview', (e) => e.preventDefault());
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', servir(RACINE));
    const s = session.defaultSession;
    s.setPermissionRequestHandler((_c, _p, repondre) => repondre(false));
    s.setPermissionCheckHandler(() => false);
    // Aucune connexion : tout ce qui n'est pas un fichier de l'application est refusé.
    s.webRequest.onBeforeRequest((d, repondre) => repondre({ cancel: !/^(app|devtools):/.test(d.url) }));

    creerHud();
    creerPanneau();
    creerIcone();
    appliquerRaccourcis();
    hud.once('ready-to-show', montrerHud);
    panneau.once('ready-to-show', () => {
      // D'habitude, seul l'affichage en jeu apparaît. Le panneau s'ouvre s'il y a quelque chose à faire ou à lire.
      const aDire = lecture.origine === 'precedent' || raccourcisEnEchec.length || !etat.reglages.suivi.vu;
      if (!etat.pret || etat.reglages.fenetreNormale || aDire) ouvrirPanneau();
    });

    for (const ev of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(ev, () => { poserHud(); diffuser(); });
    powerMonitor.on('suspend', sauver);
    setInterval(battre, 1000);
    setInterval(() => {
      const { ecran, journal } = etat.reglages.suivi;
      // Le journal d'abord : il sait depuis quand on est en ville, l'écran non.
      if (etat.pret && (ecran || journal) && (!journal || suiveur.infos().regarde)) regard.tic(ecran);
    }, 250);
  });
}
