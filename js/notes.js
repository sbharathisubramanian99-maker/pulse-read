// Notes are kept only in this browser, on this phone.
const ready = new Promise((ok, no) => {
  const r = indexedDB.open('pulse-read', 1); r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
ready.catch(() => {});
const run = async (mode, f) => {
  const db = await ready;
  return new Promise((ok, no) => { const t = db.transaction('notes', mode, { durability: 'strict' }), r = f(t.objectStore('notes')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || new Error('not saved')); });
};
export const all = async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.changed - a.changed);
export const get = id => run('readonly', s => s.get(id));
export const put = n => run('readwrite', s => s.put(n));
export const remove = id => run('readwrite', s => s.delete(id));
