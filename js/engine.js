// The speech engine. Runs in its own worker so that the screen stays smooth.
import * as ort from '../ort/ort.wasm.min.mjs';
import { RATE, resample, features, trim, levels, join, Splitter } from './audio.js';
import { compile, read, find, flat, TERMS, SHORT, CANCER, SHORTS } from './terms.js';
import { loadGuide, guided, guarded, plainPath } from './guide.js';
import { load, level } from './check.js';
import { prepare, closest, clearly } from './suggest.js';
import { repair } from './repair.js';

const BASE = new URL('../', import.meta.url), CACHE = 'speech-model-v1';
let session, tokens, terms, guide = null, lists, pool, real, usual, drugs, own = [], more = [], mine = new Set(), split, rate, early = null, chain = Promise.resolve(), waiting = 0, pace = 0, run = 0;

// iPhones can refuse a very large shared memory reservation, so ask for less until one is accepted.
const Mem = WebAssembly.Memory;
let heap;
WebAssembly.Memory = function (d) {
  for (let max = d.maximum; ; max = max >> 1) {
    try { return (heap = new Mem(d.maximum ? { ...d, maximum: max } : d)); } catch (e) { if (!d.maximum || max <= 8192) throw e; }
  }
};
WebAssembly.Memory.prototype = Mem.prototype;

// Fetches one file, or takes it from this phone's saved copy, and checks that it arrived intact.
async function getPart(p, target, store, tick) {
  const url = new URL('model/' + p.name, BASE).href;
  for (let attempt = 1; ; attempt++) {
    try {
      const hit = attempt === 1 && store ? await store.match(url) : null, res = hit || (await fetch(url, { cache: 'no-store' }));
      if (!res.ok) throw new Error('Download failed (' + res.status + ')');
      let n = 0; const rd = res.body.getReader();
      for (let c; !(c = await rd.read()).done;) {
        if (n + c.value.length > p.size) throw new Error('A model file has the wrong size');
        target.set(c.value, n); n += c.value.length; tick(n, !!hit);
      }
      const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', target))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (n !== p.size || sum !== p.sha256) throw new Error('A model file arrived damaged');
      if (!hit) await store?.put(url, new Response(target.slice())).catch(() => {});
      return hit ? 0 : n;
    } catch (e) { if (attempt === 4) throw e; await new Promise(r => setTimeout(r, 800 * attempt)); }
  }
}

async function small(name) { // a small file, with a few more tries when the connection is poor
  for (let i = 1; ; i++) try { const r = await fetch(new URL(name, BASE)); if (!r.ok) throw new Error('Download failed (' + r.status + ')'); return await r.text(); } catch (e) { if (i === 4) throw e; await new Promise(r => setTimeout(r, 800 * i)); }
}

// Saves a newer model on the phone, one part at a time, while the present one keeps working.
async function getAll(name) {
  const info = JSON.parse(await small('model/' + name)), store = await caches.open(CACHE); let at = 0;
  for (const p of [info.graph, ...info.parts]) { await getPart(p, new Uint8Array(p.size), store, n => postMessage({ type: 'progress', done: at + n, total: info.graph.size + info.size })); at += p.size; if (!(await store.match(new URL('model/' + p.name, BASE).href))) throw new Error('This phone has no room for the model'); }
  postMessage({ type: 'saved' });
}

// The language guide is a small file. A phone that has it uses it from the start, another one fetches it once.
async function getGuide(p, store) {
  try {
    const url = new URL('model/' + p.name, BASE).href, data = new Uint8Array(p.size); await getPart(p, data, store, () => {}); guide = loadGuide(data.buffer); postMessage({ type: 'guide', state: 'on' });
    for (const k of (await store?.keys()) || []) if (/\/guide-[^/]*$/.test(k.url) && k.url !== url) await store.delete(k);
  } catch (e) { postMessage({ type: 'guide', state: 'missing, ' + (e?.message || e) }); } // the app works without it
}

async function init(o) {
  const t0 = performance.now(), info = JSON.parse(await small('model/' + (o.model || 'model.json'))); lists = load(await small('model/words.txt')); drugs = prepare(lists.drugs);
  const store = await caches.open(CACHE).catch(() => null), graph = new Uint8Array(info.graph.size);
  let weights = new Uint8Array(info.size), at = 0, fetched = await getPart(info.graph, graph, store, () => {});
  for (const p of info.parts) {
    const from = at;
    fetched += await getPart(p, weights.subarray(at, at + p.size), store, (n, cached) => postMessage({ type: 'progress', done: from + n, total: info.size, cached }));
    at += p.size;
  }
  tokens = info.tokens; learn();
  const soon = info.guide && (fetched || (await store?.match(new URL('model/' + info.guide.name, BASE).href))); if (soon) await getGuide(info.guide, store);
  const t1 = performance.now(); postMessage({ type: 'starting' });
  ort.env.wasm.wasmPaths = new URL('ort/', BASE).href;
  ort.env.wasm.numThreads = o.threads || (self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1);
  session = await ort.InferenceSession.create(graph, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', externalData: [{ path: 'weights.bin', data: weights }], ...(o.session || {}) });
  weights = null;
  await transcribe(new Float32Array(RATE)); // warm up
  postMessage({ type: 'ready', loadMs: t1 - t0, startMs: performance.now() - t1, fetched, threads: ort.env.wasm.numThreads, heapMB: Math.round((heap?.buffer.byteLength || 0) / 1048576) });
  if (info.guide && !soon) getGuide(info.guide, store);
}

// The doctor's own words are listened for as well, but never drug names: those must not be swapped by sound.
function learn() { mine = new Set([...own, ...more].flatMap(t => t.toLowerCase().split(/[^a-z]+/))); if (tokens) terms = compile(tokens, [...own, ...more].filter(w => w.replace(/[^a-z0-9]/gi, '').length > 2 && !w.split(/[^A-Za-z]+/).some(p => level(p) === 3))); }

const allReal = () => (real ||= [...prepare(lists.first, 0.08), ...prepare(lists.rest)]); // medical words and drug names
const isShort = w => w.length > 2 && SHORTS.has(w), isSure = (heard, name) => clearly(heard, name, drugs);
async function transcribe(x) {
  const f = features(x); if (!f.frames) return { text: '', guess: [] };
  const r = await session.run({
    x: new ort.Tensor('float32', f.data, [1, f.frames, f.bands]),
    mask: new ort.Tensor('int64', new BigInt64Array(f.frames).fill(1n), [1, f.frames]),
  });
  const { data, dims } = r.logits, T = dims[1], V = dims[2], lp = new Float32Array(T * V);
  for (let o = 0; o < T * V; o += V) { // scores to log probabilities
    let m = -Infinity, s = 0; for (let v = 0; v < V; v++) if (data[o + v] > m) m = data[o + v];
    for (let v = 0; v < V; v++) s += Math.exp(data[o + v] - m); s = Math.log(s) + m; for (let v = 0; v < V; v++) lp[o + v] = data[o + v] - s;
  }
  r.logits.dispose?.(); r.logits_len.dispose?.();
  const g = guide ? guarded(plainPath(lp, T, V), guided(guide, lp, T, V, { weight: 0.4, bonus: 1 }), tokens, level, isShort, isSure) : {};
  const mend = words => repair(words, lp, T, V, tokens, { level: w => level(w) || +mine.has(w.toLowerCase()), pool: allReal(), drugs, plain: () => (usual ||= prepare(lists.plain.filter(w => w.length > 5))) });
  const out = read(terms, lp, T, V, tokens, { level, ...g, mend, seen: words => remember(words, lp, T) });
  return { ...out, clear: surest(lp, T, V) >= 0.7 && known(out.text) };
}
// How sure the model was of its least sure letters.
function surest(lp, T, V) {
  let least = 0, now = -Infinity, was = -1;
  for (let t = 0; t <= T; t++) {
    let m = 0; if (t < T) for (let v = 1; v < V; v++) if (lp[t * V + v] > lp[t * V + m]) m = v;
    if (m !== was || t === T) { if (was > 3) least = Math.min(least, now); was = m; now = -Infinity; } if (t < T) now = Math.max(now, lp[t * V + m]);
  }
  return Math.exp(least);
}
const known = text => { const t = text.replace(/\{[^{}]*\}/g, ' '); return !/[{}]/.test(t) && t.split(/[^A-Za-z']+/).every(w => !w || /^[aAI]$/.test(w) || (w.length > 1 && level(w))); }; // only real words and whole commands
// The scores of the last few minutes are kept in a compact form, so that a doubtful word can be compared with similar words by its sound.
let heard = [], kept = 0;
function remember(words, lp, T) {
  if (!words.length) return; const q = new Uint8Array(lp.length); for (let i = 0; i < q.length; i++) q[i] = Math.min(255, -16 * lp[i]);
  heard.push({ words, q, T }); kept += q.length; while (kept > 8e6) kept -= heard.shift().q.length;
}
// The words that sound most like a doubtful one: the doctor's own words, drugs, medical words and op note terms. The doctor chooses, the app only suggests.
function ideas(word, count = 5) {
  if (!lists || !tokens) return []; pool ||= [...prepare([...TERMS, ...SHORT, ...CANCER], 0.08), ...allReal()];
  const k = flat(word), near = closest(word, [...prepare(own, 0.16), ...pool], 40).filter(w => flat(w) !== k), V = tokens.length; if (!near.length || !k) return [];
  for (let r = heard.length - 1; r >= 0; r--) {
    const { words, q, T } = heard[r]; let i = -1, j = 0;
    for (let a = 0; a < words.length && i < 0; a++) for (let z = a, s = ''; z < Math.min(words.length, a + 5); z++) { s += flat(words[z].s); if (s === k) { i = a; j = z; break; } }
    if (i < 0) continue;
    const from = Math.max(0, (words[i - 1]?.z ?? -1) - 3), to = Math.min(T, (words[j + 1]?.a ?? T) + 3), part = Float32Array.from(q.subarray(from * V, to * V), x => -x / 16), cost = {};
    for (const h of find(compile(tokens, near, true), part, to - from, V, tokens, 40).hits) { const w = h.term.write; if (!(w in cost) || h.cost < cost[w]) cost[w] = h.cost; }
    near.sort((a, b) => (cost[a] ?? 99) - (cost[b] ?? 99)); break;
  }
  return near.slice(0, count);
}
async function hear(x, from) {
  const t = performance.now(), r = resample(x, from), y = trim(r), { text, guess, clear } = y ? await transcribe(y) : { text: '', guess: [], clear: true }, audioS = (y?.length || 0) / RATE, ms = performance.now() - t;
  if (audioS > 1) pace = pace ? pace * 0.7 + (0.3 * ms) / audioS : ms / audioS; // milliseconds for each second of speech
  return { y, text, guess, clear, audioS, ms, ...levels(r) };
}
// last: the dictation has ended. If the whole sentence is read again right away, its last piece is not read alone before that.
function queue(x, from, id, ready, last) {
  const mine = run, n = id ? 0 : ++count, ended = performance.now(); waiting++;
  chain = chain.then(async () => {
    if (last && !ready) {
      const r = resample(x, from), y = trim(r);
      if (y && twice([...group, { y }])) { group.push({ n, y, text: '', unread: true }); return postMessage({ type: 'text', n, run: mine, text: '', later: true, guess: [], audioS: 0, ms: 0, ...levels(r) }); }
    }
    const { y, clear, ...h } = await (ready || hear(x, from));
    if (n && mine === run && y) { group.push({ n, y, text: h.text, clear }); if (ENDS.test(h.text) || group.reduce((s, p) => s + p.y.length, 0) > 10 * RATE) again(); }
    postMessage({ type: 'text', id, n, run: mine, ...h, waitMs: performance.now() - ended, heapMB: Math.round((heap?.buffer.byteLength || 0) / 1048576) });
  }).catch(e => postMessage({ type: 'error', where: 'transcribe', message: String(e?.message || e) })).then(() => waiting--);
}
// Words are heard far better in a whole sentence than in short pieces between pauses. So when a sentence
// has ended, its pieces are joined and read once more, and the app corrects the note. That changes nothing when
// the pieces are long or were all heard clearly, and it is too much for a slow phone.
const ENDS = /\{[^{}]*(?:stop|line|paragraph|section|heading|point|question mark)\s*\}[\s.]*$/i, letters = s => s.replace(/[^a-z0-9]/gi, '').length;
let group = [], count = 0;
function twice(g) {
  const all = g.reduce((s, p) => s + p.y.length, 0) / RATE, most = Math.max(0, ...g.map(p => p.y.length)) / RATE;
  return g.length > 1 && pace <= 600 && all < 4 * g.length && !(most > 4 && most > all * 0.8) && !g.every(p => p.clear);
}
function again() {
  const g = group, mine = run; group = []; if (!g.some(p => p.unread) && !twice(g)) return;
  waiting++;
  chain = chain.then(async () => {
    const read = async part => { const t = performance.now(), y = join(part.map(p => p.y)), { clear, ...r } = await transcribe(y); return { type: 'again', run: mine, ns: part.map(p => p.n), ...r, audioS: y.length / RATE, ms: performance.now() - t }; };
    const r = await read(g); if (letters(r.text) >= 0.6 * letters(g.map(p => p.text).join(''))) postMessage(r); else for (const p of g) if (p.unread) postMessage(await read([p]));
  }).catch(e => postMessage({ type: 'error', where: 'reading again', message: String(e?.message || e) })).then(() => waiting--);
}
// Quiet voices of other people are not typed. They are kept until the next dictation begins, so that the doctor can still add them.
let aside = [];
const leave = s => { aside.push(resample(s, rate)); while (aside.length > 1 && aside.reduce((n, x) => n + x.length, 0) > 300 * RATE) aside.shift(); postMessage({ type: 'aside', run, count: aside.length }); };
function addAside(id) {
  const L = aside; aside = []; chain = chain.then(async () => {
    const all = { text: [], guess: [] }; for (const x of L) { const h = await hear(x, RATE); if (h.text) all.text.push(h.text); all.guess.push(...h.guess); }
    postMessage({ type: 'text', id, text: all.text.join(' '), guess: all.guess });
  }).catch(e => { postMessage({ type: 'error', where: 'adding the quiet voice', message: String(e?.message || e) }); postMessage({ type: 'text', id, text: '', guess: [] }); });
}
const done = (s, last) => { if (s.far) leave(s); else queue(s, rate, undefined, early?.mark === split.mark ? early.work : null, last); early = null; };

self.onmessage = ({ data: m }) => {
  if (m.type === 'init') { own = m.words || []; more = m.more || []; // speech that arrives before the model is ready waits its turn
    const p = init(m); p.catch(e => postMessage({ type: 'error', where: 'init', message: String(e?.message || e) })); chain = p.catch(() => {});
  }
  else if (m.type === 'start') { group = []; aside = []; count = 0; run = m.run; rate = m.rate; early = null; split = new Splitter(rate, m.split); }
  else if (m.type === 'audio' && split) {
    for (const s of split.push(m.data)) done(s);
    // After a third of a second of quiet, a short piece is converted at once instead of waiting for the full pause.
    if (split.on && split.quiet >= 11 && early?.mark !== split.mark && !waiting && pace && split.w.length * 0.03 * pace < 900) { const x = split.peek(); if (!x.far) { const work = chain.then(() => hear(x, rate)); work.catch(() => {}); early = { mark: split.mark, work }; } }
    if (group.length > 1 && !waiting && split.idle > 80) again(); // about three seconds of silence
    postMessage({ type: 'level', level: split.level, noisy: split.noisy });
  }
  else if (m.type === 'stop') { const s = split?.end(); if (s) done(s, m.whole); split = early = null; const r = run; chain = chain.then(() => { again(); chain = chain.then(() => postMessage({ type: 'stopped', run: r })); }); }
  else if (m.type === 'words') { own = m.words; more = m.more; learn(); }
  else if (m.type === 'ideas') { let list = []; try { list = ideas(m.word); } catch {} postMessage({ type: 'ideas', word: m.word, list }); }
  else if (m.type === 'clip') queue(m.data, m.rate, m.id);
  else if (m.type === 'aside') addAside(m.id);
  else if (m.type === 'save') getAll(m.model).catch(e => postMessage({ type: 'error', where: 'saving', message: String(e?.message || e) }));
};
