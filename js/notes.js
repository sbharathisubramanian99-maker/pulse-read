// Notes are kept only in this browser, on this phone. With a PIN they are kept locked.
import * as lock from './lock.js';
export const PIN = '#pin'; // the place of the locked key, in the same store as the notes, so that both always change together
let key = null;
const ready = new Promise((ok, no) => {
  const r = indexedDB.open('pulse-read', 1); r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
ready.catch(() => {});
const run = async (mode, f) => {
  const db = await ready;
  return new Promise((ok, no) => { const t = db.transaction('notes', mode, { durability: 'strict' }), r = f(t.objectStore('notes')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('not saved')); });
};
const raw = async () => (await run('readonly', s => s.getAll())).filter(n => n.id !== PIN);
const record = () => run('readonly', s => s.get(PIN));
const need = async () => { if (!key && (await record())) throw new Error('the notes are locked'); return key; }; // never writes an open note beside locked ones

export const all = async () => { const k = await need(); return (await Promise.all((await raw()).map(n => lock.open(k, n)))).sort((a, b) => b.changed - a.changed); };
export const get = async id => { const k = await need(), n = await run('readonly', s => s.get(id)); return n && lock.open(k, n); };
export const put = async n => { const k = await need(), v = k ? await lock.seal(k, n) : n; return run('readwrite', s => s.put(v)); };
export const remove = id => run('readwrite', s => s.delete(id));

// For the move to the new link: all records exactly as they are kept, also locked ones. A newer note is never replaced by an older one.
export const dump = () => run('readonly', s => s.getAll());
export async function take(list) {
  const here = await dump(), pin = L => L.find(n => n.id === PIN)?.data.join(), a = pin(here), b = pin(list); if (here.length && a !== b) throw new Error('PIN'); // locked and open notes, or two different locks, must not be mixed
  const old = new Map(here.map(n => [n.id, n])), L = list.filter(n => !old.has(n.id) || (n.id !== PIN && n.changed > old.get(n.id).changed));
  await run('readwrite', s => { for (const n of L) s.put(n); }); return (await raw()).length;
}

export const hasPin = async () => !!(await record());
export const isLocked = async () => !key && (await hasPin());
export const close = () => { key = null; };
export async function check(pin) { const r = await record(); return !!r && !!(await lock.unwrap(r, pin)); }
export async function wipe() { await run('readwrite', s => s.clear()); key = null; }
export async function unlock(pin) { const r = await record(); if (r) key = await lock.unwrap(r, pin); return !r || !!key; }
// Turns the PIN on, or changes it. All notes and the locked key are written in one step: either everything changes or nothing.
export async function setPin(pin) {
  const old = await need(), k = old || (await lock.make()), rec = { id: PIN, ...(await lock.wrap(k, pin)) }, L = old ? [] : await Promise.all((await raw()).map(n => lock.seal(k, n)));
  await run('readwrite', s => { for (const n of L) s.put(n); return s.put(rec); }); key = k;
}
export async function dropPin() { const L = await all(); await run('readwrite', s => { for (const n of L) s.put(n); return s.delete(PIN); }); key = null; }
