// Petit stockage local (IndexedDB) : tout reste sur le téléphone, même sans réseau.
const DB_NAME = 'londres';
const VERSION = 1;
let dbp;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('kv');
      const pts = db.createObjectStore('points', { keyPath: 'id', autoIncrement: true });
      pts.createIndex('day', 'day');
      const ph = db.createObjectStore('photos', { keyPath: 'id' });
      ph.createIndex('day', 'day');
      db.createObjectStore('outbox', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => resolve(out && 'result' in out ? out.result : out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

export const kv = {
  get: (k) => tx('kv', 'readonly', (s) => s.get(k)),
  set: (k, v) => tx('kv', 'readwrite', (s) => s.put(v, k)),
  del: (k) => tx('kv', 'readwrite', (s) => s.delete(k)),
};

export const store = {
  put: (name, v) => tx(name, 'readwrite', (s) => s.put(v)),
  get: (name, id) => tx(name, 'readonly', (s) => s.get(id)),
  del: (name, id) => tx(name, 'readwrite', (s) => s.delete(id)),
  all: (name) => tx(name, 'readonly', (s) => s.getAll()),
  byDay: (name, day) => tx(name, 'readonly', (s) => s.index('day').getAll(day)),
  clear: (name) => tx(name, 'readwrite', (s) => s.clear()),
};
