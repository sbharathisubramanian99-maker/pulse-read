// Keeps the app working without internet, and stops it sending anything to other websites.
const VERSION = 'app-16';
const FILES = ['./', 'app.webmanifest', 'icon-192.png', 'js/old.js', 'js/app.js', 'js/note.js', 'js/notes.js', 'js/lock.js', 'js/commands.js', 'js/capture.js', 'js/mic.js', 'js/engine.js', 'js/audio.js', 'js/terms.js', 'js/check.js', 'js/guide.js', 'js/suggest.js', 'js/repair.js', 'js/british.js', 'js/link.js', 'js/move.js', 'move.html', 'model/model.json', 'model/model-1.json', 'model/model-2.json', 'model/model-3.json', 'model/words.txt',
  'ort/ort.wasm.min.mjs', 'ort/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.wasm', 'samples/sample.wav'];
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; object-src 'none'";
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('app-') && k !== VERSION); for (const k of old) await caches.delete(k);
  await self.clients.claim();
  // The first test version cannot refresh itself, so open the new one in its place. Later versions do it when it is safe.
  if (old.includes('app-1') || old.includes('app-2')) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.bin') || u.pathname.endsWith('.onnx')) return;
  e.respondWith((async () => {
    const res = (await (await caches.open(VERSION)).match(e.request, { ignoreSearch: true })) || (await fetch(e.request));
    if (!res.ok || res.type === 'opaqueredirect') return res;
    const h = new Headers(res.headers);
    if (!u.pathname.endsWith('/move.html')) { h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); } // the page that moves the notes must be able to talk to the other link
    h.set('Content-Security-Policy', CSP);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  })());
});
