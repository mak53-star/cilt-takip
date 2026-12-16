/* Veri katmanı. Her kayıtta userId vardır; ileride sunucuya aynı yapıyla taşınabilir. */
'use strict';

const DB_NAME = 'cilt-takip';
const SCHEMA_VERSION = 1;
const USER_ID = 'local';
const STORES = ['days', 'meals', 'foods', 'photos', 'meds', 'medlogs', 'settings'];

let dbPromise = null;

function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, SCHEMA_VERSION);
      req.onupgradeneeded = () => {
        for (const s of STORES) {
          if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function tx(stores, mode, work) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    const result = work(t);
    t.oncomplete = () => resolve(result && 'result' in result ? result.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const DB = {
  get: (store, id) => tx([store], 'readonly', t => t.objectStore(store).get(id)),
  all: store => tx([store], 'readonly', t => t.objectStore(store).getAll()),
  put: (store, value) => tx([store], 'readwrite', t => { t.objectStore(store).put({ ...value, userId: USER_ID, updatedAt: new Date().toISOString() }); }),
  del: (store, id) => tx([store], 'readwrite', t => { t.objectStore(store).delete(id); }),

  async exportAll() {
    const data = {};
    for (const s of STORES) data[s] = await DB.all(s);
    return { app: DB_NAME, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data };
  },

  /* Yedeği yükler. Önce tamamı denetlenir, sonra tek işlemde yazılır: yarım yükleme olmaz. */
  async importAll(backup) {
    if (!backup || backup.app !== DB_NAME || !backup.data) throw new Error('Bu dosya bu uygulamanın yedeği değil.');
    if (backup.schemaVersion > SCHEMA_VERSION) throw new Error('Yedek daha yeni bir sürümden. Önce uygulamayı güncelle.');
    for (const s of STORES) {
      const rows = backup.data[s];
      if (!Array.isArray(rows) || rows.some(r => !r || typeof r.id !== 'string')) throw new Error('Yedek dosyası bozuk: ' + s);
    }
    await tx(STORES, 'readwrite', t => {
      for (const s of STORES) {
        const os = t.objectStore(s);
        os.clear();
        for (const row of backup.data[s]) os.put(row);
      }
    });
  },

  wipe: () => tx(STORES, 'readwrite', t => { for (const s of STORES) t.objectStore(s).clear(); }),
};
