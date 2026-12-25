// Perpète : overlay non officiel pour ROB RUN.
// Le programme ne lit ni la mémoire, ni l'écran, ni le réseau du jeu, et n'envoie aucune touche.
// Il affiche deux fenêtres ordinaires et réagit à cinq raccourcis clavier.
import {
  app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, powerMonitor, protocol, screen, session, shell, Tray,
} from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import { creerStockage } from './stockage.js';
import { servir } from './protocole.js';
import { annulable, assainir, reduire, reprendre } from '../moteur/etat.js';
import { accrocher, centrer, degager, placer } from '../moteur/placement.js';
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
  };
}

function envoyer(fenetre, ...message) {
  if (fenetre && !fenetre.isDestroyed()) fenetre.webContents.send(...message);
}

function diffuser() {
  const i = infos();
  for (const f of [hud, panneau]) envoyer(f, 'etat', etat, i);
}

function agir(action) {
  const avant = etat;
  const apres = reduire(etat, action, Date.now());
  if (apres === avant) return;
  etat = apres;
  // Une fois la partie commencée, « Revenir en arrière » ne ramène pas à l'écran d'accueil.
  if (!avant.pret) passe = [];
  else if (annulable(action.type)) passe = [...passe, { ...avant, reglages: null }].slice(-30);
  apresChangement(avant);
}

function annuler() {
  const precedent = passe.at(-1);
  if (!precedent) return;
  const avant = etat;
  passe = passe.slice(0, -1);
  etat = { ...precedent, reglages: etat.reglages };
  apresChangement(avant);
}

function apresChangement(avant) {
  const r = etat.reglages;
  const a = avant.reglages;
  if (r !== a) {
    if (JSON.stringify(r.raccourcis) !== JSON.stringify(a.raccourcis)) appliquerRaccourcis();
    if (r.fenetreNormale !== a.fenetreNormale) recreerPanneau();
    if (!deplacement) poserHud();
  }
  diffuser();
  if (etat.pret !== avant.pret) montrerHud();
  sauverBientot();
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

const auDessus = (f) => {
  f.setAlwaysOnTop(true, 'screen-saver');
  f.moveTop();
};

/** Ordre des fenêtres : le jeu, l'affichage, puis le panneau (sauf quand on déplace l'affichage). */
function remonter() {
  if (hud?.isVisible()) auDessus(hud);
  if (panneau && !panneau.isDestroyed() && panneau.isVisible() && !etat.reglages.fenetreNormale && !deplacement) auDessus(panneau);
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
    if (panneau && !panneau.isDestroyed() && panneau.isVisible()) panneau.focus();
  }
  diffuser();
}

function creerPanneau(onglet = 'plan') {
  const normale = etat.reglages.fenetreNormale;
  panneau = new BrowserWindow({
    ...centrer({ width: 940, height: 640 }, ecranDuPanneau().workArea),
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

const DEMANDES = {
  'panneau/fermer': () => fermerPanneau(),
  'hud/hauteur'(h) {
    if (typeof h !== 'number' || !Number.isFinite(h)) return;
    hauteurHud = Math.min(1200, Math.max(20, Math.ceil(h)));
    if (!deplacement) poserHud();
    else hud.setSize(tailleHud().width, hauteurHud);
  },
  'hud/deplacer': (actif) => deplacerHud(actif === true),
  'raccourcis/pause'(actif) {
    if (actif !== true) return reprendreRaccourcis();
    raccourcisEnPause = true;
    globalShortcut.unregisterAll();
    return undefined;
  },
  annuler: () => annuler(),
  son: () => jouer('pret'),
  source: (i) => { if (Number.isInteger(i) && SOURCES[i]) shell.openExternal(SOURCES[i].url); },
  dossier: () => shell.openPath(stockage.dossier),
  relancer() {
    app.relaunch();
    app.quit();
  },
  quitter: () => app.quit(),
  async exporter() {
    const { canceled, filePath } = await dialog.showSaveDialog(panneau, {
      title: 'Enregistrer une copie', defaultPath: 'perpete-sauvegarde.json', filters: [{ name: 'Sauvegarde Perpète', extensions: ['json'] }],
    });
    if (canceled || !filePath) return null;
    try {
      await writeFile(filePath, JSON.stringify(etat, null, 2), 'utf8');
      return { ok: true, message: 'Copie enregistrée.' };
    } catch {
      return { ok: false, message: 'Écriture impossible dans ce dossier. Choisis-en un autre.' };
    }
  },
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
      if (!etat.pret || etat.reglages.fenetreNormale || lecture.origine === 'precedent' || raccourcisEnEchec.length) ouvrirPanneau();
    });

    for (const ev of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(ev, () => { poserHud(); diffuser(); });
    powerMonitor.on('suspend', sauver);
    setInterval(battre, 1000);
  });
}
