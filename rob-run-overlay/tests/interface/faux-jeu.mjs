// Un faux ROB RUN pour les tests : une fenêtre plein écran, au bon titre, qui montre une maquette.
import { app, BrowserWindow, screen } from 'electron';
import { readFileSync } from 'node:fs';

app.disableHardwareAcceleration();
app.setPath('userData', process.env.FAUX_JEU_DONNEES);
app.whenReady().then(async () => {
  const jeu = new BrowserWindow({ ...screen.getPrimaryDisplay().bounds, title: process.env.FAUX_JEU_TITRE, frame: false, fullscreen: true, backgroundColor: '#000000', show: false });
  jeu.on('page-title-updated', (e) => e.preventDefault());
  await jeu.loadURL('data:text/html,<body style="margin:0;overflow:hidden;cursor:none"><img style="display:block;width:100vw;height:100vh" alt="">');
  jeu.show();
  /** nom : une image de tests/ecrans, ou null pour un écran noir. */
  global.montrer = async (nom) => {
    const url = nom ? `data:image/png;base64,${readFileSync(new URL(`../ecrans/${nom}.png`, import.meta.url)).toString('base64')}` : '';
    await jeu.webContents.executeJavaScript(`(async () => { const i = document.images[0]; i.hidden = ${!nom}; if (${Boolean(nom)}) { i.src = ${JSON.stringify(url)}; await i.decode(); } })()`);
  };
  global.pret = true;
});
