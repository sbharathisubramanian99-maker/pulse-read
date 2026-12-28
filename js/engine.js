// The speech engine. Runs in its own worker so that the screen stays smooth.
import * as ort from '../ort/ort.wasm.min.mjs';
import { RATE, resample, features, Splitter } from './audio.js';

const BASE = new URL('../', import.meta.url), CACHE = 'speech-model-v1';
let session, tokens, split, rate, chain = Promise.resolve(), run = 0;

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

async function init(o) {
  const t0 = performance.now(), info = await (await fetch(new URL('model/model.json', BASE))).json();
  const store = await caches.open(CACHE).catch(() => null), graph = new Uint8Array(info.graph.size);
  let weights = new Uint8Array(info.size), at = 0, fetched = await getPart(info.graph, graph, store, () => {});
  for (const p of info.parts) {
    const from = at;
    fetched += await getPart(p, weights.subarray(at, at + p.size), store, (n, cached) => postMessage({ type: 'progress', done: from + n, total: info.size, cached }));
    at += p.size;
  }
  tokens = info.tokens;
  const t1 = performance.now(); postMessage({ type: 'starting' });
  ort.env.wasm.wasmPaths = new URL('ort/', BASE).href;
  ort.env.wasm.numThreads = o.threads || (self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1);
  session = await ort.InferenceSession.create(graph, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', externalData: [{ path: 'weights.bin', data: weights }], ...(o.session || {}) });
  weights = null;
  await transcribe(new Float32Array(RATE)); // warm up
  postMessage({ type: 'ready', loadMs: t1 - t0, startMs: performance.now() - t1, fetched, threads: ort.env.wasm.numThreads, heapMB: Math.round((heap?.buffer.byteLength || 0) / 1048576) });
}

export function decode(logits, T, V, tok = tokens) {
  let prev = -1, s = '';
  for (let t = 0; t < T; t++) {
    let b = 0; for (let v = 1, o = t * V; v < V; v++) if (logits[o + v] > logits[o + b]) b = v;
    if (b !== prev && b > 3) s += tok[b];
    prev = b;
  }
  return s.replace(/▁/g, ' ').trim();
}

async function transcribe(x) {
  const f = features(x); if (!f.frames) return '';
  const r = await session.run({
    x: new ort.Tensor('float32', f.data, [1, f.frames, f.bands]),
    mask: new ort.Tensor('int64', new BigInt64Array(f.frames).fill(1n), [1, f.frames]),
  });
  const { data, dims } = r.logits, out = decode(data, dims[1], dims[2]);
  r.logits.dispose?.(); r.logits_len.dispose?.(); return out;
}

function queue(x, from, id) {
  const mine = run;
  chain = chain.then(async () => {
    const t = performance.now(), y = resample(x, from), text = await transcribe(y);
    postMessage({ type: 'text', id, run: mine, text, audioS: y.length / RATE, heapMB: Math.round((heap?.buffer.byteLength || 0) / 1048576), ms: performance.now() - t });
  }).catch(e => postMessage({ type: 'error', where: 'transcribe', message: String(e?.message || e) }));
}

self.onmessage = async ({ data: m }) => {
  if (m.type === 'init') init(m).catch(e => postMessage({ type: 'error', where: 'init', message: String(e?.message || e) }));
  else if (m.type === 'start') { run = m.run; rate = m.rate; split = new Splitter(rate, m.split); }
  else if (m.type === 'audio' && split) { for (const s of split.push(m.data)) queue(s, rate); postMessage({ type: 'level', level: split.level, speech: split.on }); }
  else if (m.type === 'stop') { const s = split?.end(); split = null; if (s) queue(s, rate); const r = run; chain = chain.then(() => postMessage({ type: 'stopped', run: r })); }
  else if (m.type === 'clip') queue(m.data, m.rate, m.id);
};
