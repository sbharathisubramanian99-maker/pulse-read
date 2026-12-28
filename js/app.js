import { parse, append, polish } from './commands.js';
const $ = id => document.getElementById(id), LINES = [
  'The patient was placed in supine position, comma, under general anaesthesia, full stop.',
  'Parts painted and draped, full stop, new line, a ten millimetre umbilical port was inserted, full stop.',
  'Sigmoid colon was healthy, full stop. Post operative period uneventful, full stop.',
  'Rectus sheath closed with one zero Vicryl, comma, skin closed with three zero Ethilon, full stop.',
  'Injection ceftriaxone one gram IV twice daily, comma, injection pantoprazole forty milligrams IV once daily, full stop.',
  'Mass measuring five by four centimetres in the right lobe of the liver, full stop.',
  'Next section. (pause) Go to findings. (pause) Delete that.'];
const HEADINGS = ['Findings', 'Procedure'], NAMES = { next: 'Next section', prev: 'Previous section', undo: 'Delete that', stop: 'Stop dictation' };
let worker, ready = false, live = null, run = 0, facts = { result: [] };

// ---- phone set-up: the service worker makes offline use and faster processing possible
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(e => (facts.sw = String(e.message)));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    let done = true; try { done = sessionStorage.getItem('fresh'); sessionStorage.setItem('fresh', '1'); } catch {}
    if (!self.crossOriginIsolated && !worker && !done) location.reload();
  });
}
const status = t => ($('status').textContent = t);
function fail(where, e) { const m = where + ': ' + (e?.message || e); (facts.errors ||= []).push(m); status('Problem. ' + m); show(); }
addEventListener('error', e => fail('page', e.message)); addEventListener('unhandledrejection', e => fail('page', e.reason));

function show() {
  const f = facts, r = f.ready, L = ['Phone: ' + navigator.userAgent, `Screen app: ${matchMedia('(display-mode: standalone)').matches || !!navigator.standalone} | cores: ${navigator.hardwareConcurrency} | fast mode: ${!!self.crossOriginIsolated} | saved storage: ${f.persist ?? '-'}`];
  if (r) L.push(`Model: ${r.fetched ? 'downloaded' : 'from phone'} in ${(r.loadMs / 1000).toFixed(1)} s, started in ${(r.startMs / 1000).toFixed(1)} s, threads ${r.threads}, memory ${r.heapMB} MB`);
  if (f.rate) L.push(`Microphone: ${f.rate} Hz`);
  if (f.audio) L.push(`Speed: ${f.audio.toFixed(1)} s of speech in ${(f.ms / 1000).toFixed(1)} s (${((f.audio * 1000) / f.ms).toFixed(1)} times real time)`);
  f.result.forEach((x, i) => x && L.push(`Line ${i + 1}: ${x}`)); (f.errors || []).forEach(e => L.push('Error: ' + e));
  $('facts').textContent = L.join('\n');
}

// ---- the ECG strip: a resting heartbeat, or the strength of your voice while you speak
const strip = $('trace'), pen = strip.getContext('2d'), BEAT = [0, 0, 0, 0, 0, 6, 10, 6, 0, 0, -8, 62, -22, 0, 0, 0, 4, 13, 17, 12, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
let line = [];
function draw() {
  const w = strip.clientWidth, h = strip.clientHeight, d = devicePixelRatio || 1, gap = 5, n = Math.ceil(w / gap) + 1, y = h * 0.44;
  strip.width = w * d; strip.height = h * d; pen.scale(d, d); pen.strokeStyle = getComputedStyle(strip).color; pen.lineWidth = 2.5; pen.lineJoin = 'round'; pen.beginPath();
  for (let i = 0; i < n; i++) { const v = line.length ? line[line.length - n + i] || 0 : BEAT[(i + 6) % BEAT.length]; pen.lineTo(i * gap, y - v); }
  pen.stroke();
}
function beat(level) { const v = Math.min(66, level * 520); line.push(0, v * 0.2, -v * 0.15, v, -v * 0.4, 0); if (line.length > 1500) line = line.slice(-800); draw(); }
function rest() { line = []; draw(); }
const watch = new ResizeObserver(draw); watch.observe(strip); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);

// ---- model
$('load').onclick = () => {
  $('load').hidden = true; $('bar').hidden = false; status('Starting download…');
  navigator.storage?.persist?.().then(p => { facts.persist = p; show(); }).catch(() => {});
  worker = new Worker(new URL('./engine.js', import.meta.url), { type: 'module' });
  worker.onerror = e => fail('engine', e.message || 'could not start'); worker.onmessage = ({ data }) => on[data.type]?.(data);
  worker.postMessage({ type: 'init' });
};
const on = {
  progress: m => { $('bar').value = m.done / m.total; status(m.cached ? 'Opening the speech model…' : `Downloading: ${Math.round(m.done / 1e6)} of ${Math.round(m.total / 1e6)} MB`); },
  starting: () => status('Starting the speech engine…'),
  ready: m => { ready = true; facts.ready = m; try { localStorage.setItem('model', '1'); } catch {} $('bar').hidden = true; $('mic').hidden = false; $('sample').disabled = false; document.querySelectorAll('#lines button').forEach(b => (b.disabled = false)); status('Ready. Tap Speak.'); show(); },
  level: m => { if (live?.ctx) beat(m.level); },
  text: m => {
    facts.audio = (facts.audio || 0) + m.audioS; facts.ms = (facts.ms || 0) + m.ms;
    if (m.id === 'sample') { put($('note'), m.text, true); status(`Worked: ${m.audioS.toFixed(1)} s of speech took ${(m.ms / 1000).toFixed(1)} s.`); }
    else if (live && m.run === live.run) { live.raw.push(m.text); if (live.mode === 'pause') place(live, m.text); }
    show();
  },
  stopped: m => {
    if (!live || m.run !== live.run) return;
    if (live.mode === 'stop') live.raw.forEach(t => place(live, t));
    if (live.line !== null) facts.result[live.line] = JSON.stringify(live.raw.join(' | '));
    status(live.raw.length ? 'Done.' : 'I did not hear any speech. Please try again closer to the phone.'); live = null; idle(); show();
  },
  error: m => { fail(m.where, m.message); if (m.where === 'init') { $('bar').hidden = true; $('load').hidden = false; $('load').textContent = 'Try again'; worker.terminate(); worker = null; } },
};

// ---- text
function put(el, raw, box) {
  let text = box ? el.value : el.textContent;
  for (const x of parse(raw, HEADINGS)) {
    if (x.c && (NAMES[x.c] || x.c.startsWith('go:'))) {
      if (x.c === 'undo' && box) { text = el.last ?? text; continue; }
      if (x.c === 'stop' && live?.ctx) stop();
      text = text.replace(/\s*$/, m => (text ? '\n' : m)) + `→ ${NAMES[x.c] || 'Go to ' + x.c.slice(3)}\n`; continue;
    }
    if (x.t) el.last = text;
    text = append(text, x.t ? { t: polish(x.t) } : x);
  }
  if (box) { el.value = text; el.scrollTop = el.scrollHeight; } else el.textContent = text;
}
const place = (s, raw) => put(s.el, raw, s.line === null);

// ---- microphone
async function start(btn, el, line) {
  if (live || !ready) return;
  const s = (live = { run: ++run, raw: [], el, line, btn, mode: document.querySelector('[name=mode]:checked').value }), Ctx = self.AudioContext || self.webkitAudioContext;
  if (line !== null) el.textContent = '';
  btn.textContent = 'Stop'; btn.classList.add('on'); busy(true); status('Asking for the microphone…');
  try {
    s.ctx = new Ctx(); s.ctx.resume();
    s.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    await s.ctx.audioWorklet.addModule(new URL('./mic.js', import.meta.url)); await s.ctx.resume();
    if (live !== s || s.stopped) return release(s);
    facts.rate = s.ctx.sampleRate; worker.postMessage({ type: 'start', run: s.run, rate: s.ctx.sampleRate });
    s.node = new AudioWorkletNode(s.ctx, 'mic', { numberOfOutputs: 1 }); s.node.port.onmessage = ({ data }) => { if (!s.stopped) worker.postMessage({ type: 'audio', data }, [data.buffer]); };
    s.ctx.createMediaStreamSource(s.stream).connect(s.node); s.node.connect(s.ctx.destination);
    s.stream.getAudioTracks()[0].onended = () => { if (live === s) { stop(); (facts.errors ||= []).push('microphone was cut off'); } };
    s.lock = await navigator.wakeLock?.request('screen').catch(() => null);
    status(s.mode === 'pause' ? 'Listening. Words appear when you pause.' : 'Listening. Words appear after you tap Stop.');
  } catch (e) {
    release(s); live = null; idle();
    if (e.name === 'NotAllowedError') { fail('microphone', 'permission was refused'); status('The microphone is blocked. Allow it for this page in your browser settings, then try again.'); } else fail('microphone', (e.name || '') + ' ' + e.message);
  }
}
function release(s) { s.stream?.getTracks().forEach(t => t.stop()); s.node?.disconnect(); s.ctx?.close().catch(() => {}); s.ctx = null; s.lock?.release?.(); }
function stop() {
  const s = live; if (!s || s.stopped) return; s.stopped = true;
  if (!s.node) { release(s); live = null; idle(); return status('Stopped.'); }
  release(s); status('Converting…'); s.btn.disabled = true; worker.postMessage({ type: 'stop' });
}
function busy(b) { document.querySelectorAll('#lines button,#mic,#sample,[name=mode]').forEach(x => { if (x !== live?.btn) x.disabled = b; }); }
function idle() { $('mic').textContent = 'Speak'; rest(); document.querySelectorAll('#lines button').forEach(b => (b.textContent = 'Read')); document.querySelectorAll('.on').forEach(b => b.classList.remove('on')); busy(false); $('mic').disabled = false; }
const toggle = (b, el, line) => (live?.btn === b ? stop() : start(b, el, line));
$('mic').onclick = () => toggle($('mic'), $('note'), null);
document.addEventListener('visibilitychange', () => { if (document.hidden && live?.ctx) stop(); });

LINES.forEach((t, i) => { const li = document.createElement('li'), p = document.createElement('p'), b = document.createElement('button'), o = document.createElement('output'); p.textContent = t; b.textContent = 'Read'; b.id = 'read-' + i; b.disabled = true; b.setAttribute('aria-label', 'Read line ' + (i + 1)); b.onclick = () => toggle(b, o, i); li.append(p, b, o); $('lines').append(li); });
$('clear').onclick = () => { $('note').value = ''; };
$('sample').onclick = async () => {
  status('Converting a sample recording…');
  const v = new DataView(await (await fetch('samples/sample.wav')).arrayBuffer()); let o = 12; while (v.getUint32(o, false) !== 0x64617461) o += 8 + v.getUint32(o + 4, true);
  const x = Float32Array.from({ length: v.getUint32(o + 4, true) / 2 }, (_, i) => v.getInt16(o + 8 + i * 2, true) / 32768); worker.postMessage({ type: 'clip', data: x, rate: v.getUint32(24, true), id: 'sample' });
};
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('facts').textContent); $('copy').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('facts')); $('copy').textContent = 'Text selected: now tap Copy'; } setTimeout(() => ($('copy').textContent = 'Copy test result'), 2500); };
try { if (localStorage.getItem('model')) { $('load').textContent = 'Start speech engine'; status('The speech model is already on this phone.'); } } catch {}
show();
