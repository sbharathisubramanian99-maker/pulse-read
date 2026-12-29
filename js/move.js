// A browser keeps notes separately for each link. This page hands them over from the old link to the new one, inside the phone:
// the old page opens the new page, and the two talk directly to each other. Nothing goes over the internet.
import * as db from './notes.js';
import { OLD, NEW, NAME, atOld, atNew } from './link.js';

const $ = id => document.getElementById(id), CACHE = 'speech-model-v1', LISTS = ['mine', 'words', 'fixes', 'templates'], url = name => new URL('model/' + name, location.href).href;
const say = (text, tip = '') => { $('text').textContent = text; $('tip').textContent = tip; }, notes = n => (n === 1 ? '1 note' : `${n} notes`);
const bar = (a, b) => { $('bar').hidden = !b; $('bar').max = b || 1; $('bar').value = a; };
const SAFE = 'Nothing is lost: your notes are still at the old link. Tap the button to try again.';

// ---- the old link: gives, but only after a tap, and only to the page it opened itself at the new link
async function give() {
  const n = (await db.dump()).filter(x => x.id !== db.PIN).length; let page = null, answer = null, busy = false, late = 0;
  say(`Pulse Read has a new link: ${NAME}`, `Tap the button to move ${n ? `your ${notes(n)}, ` : ''}your words, templates and the speech model there. Everything stays inside this phone.`); $('go').hidden = false;
  const send = (m, move = [], ms = 60000) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no answer')), ms); answer = a => { clearTimeout(t); a.why ? no(new Error(a.why)) : ok(a); }; page.postMessage(m, NEW, move); });
  addEventListener('message', async e => {
    if (e.origin !== NEW || !page || e.source !== page || !e.data?.pulse) return;
    if (e.data.pulse === 'answer') return answer?.(e.data); if (e.data.pulse !== 'hello' || busy) return; busy = true; clearTimeout(late);
    try {
      say('Moving…', 'Please keep both pages open.'); const settings = Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== 'moved')), done = await send({ pulse: 'store', settings, notes: await db.dump() });
      const store = await caches.open(CACHE).catch(() => null), files = []; for (const name of e.data.want) if (await store?.match(url(name))) files.push(name);
      for (const [i, name] of files.entries()) { const bytes = await (await store.match(url(name))).arrayBuffer(); await send({ pulse: 'file', name, bytes, i, of: files.length }, [bytes]); }
      localStorage.setItem('moved', JSON.stringify(Date.now())); await send({ pulse: 'end' }); $('go').hidden = true; $('open').hidden = false; say('Done.', `${notes(done.notes)} at the new link. From now on, use only ${NAME}.`);
    } catch (x) { say(x.message === 'PIN' ? 'The PIN lock is not the same at the two links.' : 'It stopped before everything was moved.', x.message === 'PIN' ? 'Turn the PIN off at both links, then tap the button again. Nothing was changed.' : SAFE); }
    busy = false;
  });
  $('go').onclick = () => {
    if (busy) return; page = open(NEW + '/move.html', '_blank'); if (!page) return say('The browser did not open the new page.', 'Allow pop-ups for this page, then tap the button again.');
    say('Opening the new link…', 'Needs internet.'); clearTimeout(late); late = setTimeout(() => say('The new link did not answer.', 'Check the internet and tap the button again. If you came from the Home Screen icon, open the old link in Chrome or Safari instead.'), 45000);
  };
}

// ---- the new link: takes, but only from the old link
async function take() {
  if (!window.opener) { say('Pulse Read', 'To move your notes, open the old link and tap Move my notes.'); $('open').hidden = false; return; }
  navigator.serviceWorker?.register('sw.js').catch(() => {}); // so that the app opens in fast mode and works without internet
  say('Moving…', 'Please keep both pages open.'); const from = window.opener, store = await caches.open(CACHE).catch(() => null); let parts = [], count = 0, came = 0;
  try { const info = await (await fetch('model/model.json')).json(); parts = [info.graph, ...info.parts, info.guide].filter(Boolean); } catch {}
  const want = []; if (store) for (const p of parts) if (!(await store.match(url(p.name)))) want.push(p.name);
  addEventListener('message', async e => {
    if (e.origin !== OLD || e.source !== from || !e.data?.pulse) return; const m = e.data, answer = a => from.postMessage({ pulse: 'answer', ...a }, OLD);
    try {
      if (m.pulse === 'store') { count = await db.take(m.notes); settings(m.settings); answer({ notes: count }); }
      if (m.pulse === 'file') { bar(m.i + 1, m.of); if (await keepFile(parts.find(p => p.name === m.name), m.bytes, store)) came++; answer({}); }
      if (m.pulse === 'end') { bar(0, 0); const model = came === want.length; say('Done.', `${notes(count)}, your words and your templates are here now.${model ? ' The speech model came too, so there is nothing to download.' : ''}`); $('open').hidden = false; answer({}); }
    } catch (x) { answer({ why: x.message || 'not saved' }); say(x.message === 'PIN' ? 'The PIN lock is not the same at the two links.' : 'It stopped before everything was moved.', 'Go back to the old link and read what to do.'); }
  });
  from.postMessage({ pulse: 'hello', want }, OLD);
}
// Settings that are already here stay; the doctor's own lists are joined.
function settings(S) {
  for (const [k, v] of Object.entries(S)) {
    const now = localStorage.getItem(k); if (now === null || now === '""' || now === '[]') { localStorage.setItem(k, v); continue; } if (!LISTS.includes(k)) continue;
    try { const a = JSON.parse(now), id = x => (typeof x === 'string' ? x : x.name ?? x.from ?? JSON.stringify(x)).toLowerCase(), have = new Set(a.map(id)); localStorage.setItem(k, JSON.stringify([...a, ...JSON.parse(v).filter(x => !have.has(id(x)))])); } catch {}
  }
}
async function keepFile(p, bytes, store) { // a part of the speech model, if it arrived whole
  if (!p || bytes.byteLength !== p.size) return false; const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (sum !== p.sha256) return false; try { await store.put(url(p.name), new Response(bytes)); return true; } catch { return false; }
}
$('open').onclick = () => { navigator.storage?.persist?.().catch(() => {}); location.href = NEW + '/'; };
(atOld ? give() : atNew ? take() : Promise.resolve(say('Pulse Read'))).catch(e => say('Something went wrong. ' + (e?.message || e), SAFE));
