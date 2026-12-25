// Seul passage entre l'interface et le programme : quelques messages précis, rien de plus.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pont', {
  lire: () => ipcRenderer.invoke('lire'),
  agir: (action) => ipcRenderer.send('agir', action),
  commander: (nom, valeur) => ipcRenderer.invoke('commander', nom, valeur),
  surEtat: (f) => { ipcRenderer.on('etat', (_e, etat, infos) => f(etat, infos)); },
  surAppel: (f) => { ipcRenderer.on('appel', (_e, nom, valeur) => f(nom, valeur)); },
});
