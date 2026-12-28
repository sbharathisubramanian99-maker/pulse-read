// Keeps the app working without internet, and stops it sending anything to other websites.
const VERSION = 'app-2';
const FILES = ['./', 'app.webmanifest', 'icon-192.png', 'font/red-hat-display.woff2', 'js/app.js', 'js/engine.js', 'js/audio.js', 'js/commands.js', 'js/mic.js', 'model/model.json',
  'ort/ort.wasm.min.mjs', 'ort/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.wasm', 'samples/sample.wav'];
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; object-src 'none'";
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('app-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.bin') || u.pathname.endsWith('.onnx')) return;
  e.respondWith((async () => {
    const res = (await (await caches.open(VERSION)).match(e.request, { ignoreSearch: true })) || (await fetch(e.request));
    if (!res.ok || res.type === 'opaqueredirect') return res;
    const h = new Headers(res.headers);
    h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); h.set('Content-Security-Policy', CSP);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  })());
});
