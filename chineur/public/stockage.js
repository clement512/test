// Tout reste sur l'appareil, dans IndexedDB. Deux tables : « photos » et « objets ».
let base;

function ouvrir() {
  base ??= new Promise((ok, ko) => {
    const r = indexedDB.open('chineur', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('photos', { keyPath: 'id' });
      r.result.createObjectStore('objets', { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  return base;
}

async function operer(table, mode, action) {
  const db = await ouvrir();
  return new Promise((ok, ko) => {
    const t = db.transaction(table, mode);
    const r = action(t.objectStore(table));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => ko(t.error);
  });
}

export const lire = (table, id) => operer(table, 'readonly', (s) => s.get(id));
export const ecrire = (table, v) => operer(table, 'readwrite', (s) => s.put(v));
export const supprimer = (table, id) => operer(table, 'readwrite', (s) => s.delete(id));
export const lister = async (table) =>
  (await operer(table, 'readonly', (s) => s.getAll())).sort((a, b) => b.date - a.date);
