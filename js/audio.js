// Sound preparation: resampling, pause detection and the log-mel features MedASR expects.
export const RATE = 16000;

// Windowed-sinc resampler for one finished piece of audio.
export function resample(x, from, to = RATE) {
  if (from === to) return x;
  const step = from / to, cut = Math.min(1, to / from) * 0.97, half = Math.ceil(16 / cut);
  const out = new Float32Array(Math.floor(x.length / step));
  for (let i = 0; i < out.length; i++) {
    const c = i * step, a = Math.max(0, Math.ceil(c - half)), b = Math.min(x.length - 1, Math.floor(c + half));
    let s = 0;
    for (let j = a; j <= b; j++) {
      const t = c - j, u = Math.PI * cut * t;
      s += x[j] * (t === 0 ? cut : (cut * Math.sin(u)) / u) * (0.5 + 0.5 * Math.cos((Math.PI * t) / (half + 1)));
    }
    out[i] = s;
  }
  return out;
}

// Kaldi-style filterbank: 25 ms Hann window, 10 ms step, 128 mel bands from 125 to 7500 Hz.
const LEN = 400, HOP = 160, FFT = 512, BANDS = 128;
const mel = f => 1127 * Math.log(1 + f / 700);
const win = Float64Array.from({ length: LEN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (LEN - 1)));
const cosT = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / FFT));
const sinT = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / FFT));
const rev = Uint16Array.from({ length: FFT }, (_, i) => { let r = 0; for (let b = 1; b < FFT; b <<= 1) { r = (r << 1) | (i & 1); i >>= 1; } return r; });
const bank = (() => {
  const lo = mel(125), d = (mel(7500) - lo) / (BANDS + 1), rows = [];
  for (let b = 0; b < BANDS; b++) {
    const l = lo + b * d, c = l + d, r = c + d, w = [];
    let start = -1;
    for (let i = 0; i < FFT / 2; i++) {
      const m = mel((RATE / FFT) * i);
      if (m > l && m < r) { if (start < 0) start = i; w.push(m <= c ? (m - l) / (c - l) : (r - m) / (r - c)); }
    }
    rows.push({ start, w });
  }
  return rows;
})();

export function features(x) {
  const T = x.length < LEN ? 0 : 1 + Math.floor((x.length - LEN) / HOP), out = new Float32Array(T * BANDS);
  const re = new Float64Array(FFT), im = new Float64Array(FFT), p = new Float64Array(FFT / 2);
  for (let t = 0; t < T; t++) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < LEN; i++) re[rev[i]] = x[t * HOP + i] * win[i];
    for (let n = 2; n <= FFT; n <<= 1) {
      const h = n >> 1, k = FFT / n;
      for (let i = 0; i < FFT; i += n) for (let j = 0; j < h; j++) {
        const c = cosT[j * k], s = -sinT[j * k], a = i + j, b = a + h;
        const vr = re[b] * c - im[b] * s, vi = re[b] * s + im[b] * c;
        re[b] = re[a] - vr; im[b] = im[a] - vi; re[a] += vr; im[a] += vi;
      }
    }
    for (let i = 0; i < FFT / 2; i++) p[i] = re[i] * re[i] + im[i] * im[i];
    for (let b = 0; b < BANDS; b++) {
      const { start, w } = bank[b]; let s = 0;
      for (let i = 0; i < w.length; i++) s += p[start + i] * w[i];
      out[t * BANDS + b] = Math.log(Math.max(s, 1.1920928955078125e-7));
    }
  }
  return { data: out, frames: T, bands: BANDS };
}

// Splits live microphone audio at pauses. push() returns the pieces that have just ended.
export class Splitter {
  constructor(rate, { pause = 0.7, max = 16, lead = 0.6, quick = 0.6 } = {}) {
    this.rate = rate; this.quick = quick; this.n = Math.round(rate * 0.03); this.pauseN = Math.round(pause / 0.03);
    this.maxN = Math.round(max / 0.03); this.leadN = Math.round(lead / 0.03);
    this.rest = new Float32Array(0); this.w = []; this.lv = []; this.past = []; this.on = false; this.quiet = 0; this.loud = 0; this.level = 0; this.mark = 0; this.idle = 0;
  }
  push(x) {
    const a = new Float32Array(this.rest.length + x.length); a.set(this.rest); a.set(x, this.rest.length);
    const done = []; let i = 0;
    for (; i + this.n <= a.length; i += this.n) { const s = this.step(a.slice(i, i + this.n)); if (s) done.push(s); }
    this.rest = a.slice(i); return done;
  }
  step(f) {
    let e = 0; for (const v of f) e += v * v;
    const r = Math.sqrt(e / f.length); this.level = r;
    // The background level is the quietest tenth of the last 3 seconds, so a fan or other steady noise is learned quickly.
    this.past.push(r); if (this.past.length > 100) this.past.shift();
    const so = [...this.past].sort((x, y) => x - y); this.floor = so[Math.floor(so.length / 10)]; const top = so[Math.floor(so.length * 0.95)]; this.clear = 20 * Math.log10((top + 1e-6) / (this.floor + 1e-6)); // how far the voice stands above the background, in dB
    const speech = r > Math.max(this.floor * (this.on ? 1.7 : 2.5), top * 0.06, 0.0015); if (speech) this.mark++;
    this.w.push(f); this.lv.push(r);
    if (!this.on) {
      this.idle++; this.loud = speech ? this.loud + 1 : 0;
      if (this.loud >= 3) { this.on = true; this.quiet = 0; }
      else if (this.w.length > this.leadN + 3) { this.w.shift(); this.lv.shift(); }
      return null;
    }
    this.quiet = speech ? 0 : this.quiet + 1;
    // A long piece needs only a short pause, so that long speech does not keep you waiting for the text.
    const len = (this.w.length - this.quiet) * 0.03, need = len < 6 ? this.pauseN : len < 12 ? this.pauseN * this.quick : this.pauseN * this.quick * 0.7;
    if (this.quiet >= need) return this.cut(this.w.length - (this.quiet >> 1), false); // in the middle of the pause, so that soft word endings and beginnings are kept
    if (this.w.length >= this.maxN) { // no pause for a long time: cut at the quietest moment of the last 5 s
      let at = this.w.length - 1; for (let k = at; k > this.w.length - 165; k--) if (this.lv[k] < this.lv[at]) at = k;
      return this.cut(at, true);
    }
    return null;
  }
  cut(at, stay) {
    const o = join(this.w.slice(0, at)); this.w = this.w.slice(at); this.lv = this.lv.slice(at);
    this.on = stay; this.quiet = 0; this.loud = 0; this.idle = 0; return o;
  }
  peek() { return join(this.w.slice(0, this.w.length - (this.quiet >> 1))); } // the piece so far, for starting work early
  end() { const o = this.on ? join([...this.w, this.rest]) : null; this.w = []; this.lv = []; this.rest = new Float32Array(0); this.on = false; this.loud = 0; return o; }
}
// Removes silence from a finished 16 kHz piece, leaving 0.15 s around speech. Silence makes the model
// invent or drop letters, most of all in short phrases. Returns null when there is no speech at all.
export function trim(x, keep = 15) {
  const k = 160, n = Math.floor(x.length / k), lv = new Float64Array(n);
  for (let i = 0; i < n; i++) { let e = 0; for (let j = i * k; j < (i + 1) * k; j++) e += x[j] * x[j]; lv[i] = Math.sqrt(e / k); }
  const sm = lv.map((_, i) => ((lv[i - 1] || 0) + lv[i] + (lv[i + 1] || 0)) / 3), so = Float64Array.from(sm).sort(), q = p => so[Math.min(n - 1, Math.floor(n * p))] || 0;
  const th = Math.max(Math.min(q(0.1) * 2.2, q(0.95) * 0.12), q(0.95) * 0.035, 1e-4), on = new Uint8Array(n); let loud = 0;
  for (let i = 0; i < n; i++) if (sm[i] > th) { loud++; on.fill(1, Math.max(0, i - keep), Math.min(n, i + keep + 1)); }
  if (loud < 12) return null;
  const out = []; for (let i = 0; i < n; i++) if (on[i]) out.push(x.subarray(i * k, (i + 1) * k));
  return join(out);
}
// How loud the voice and the background are, in dB.
export function levels(x, k = 320) {
  const l = []; for (let i = 0; i + k <= x.length; i += k) { let e = 1e-12; for (let j = i; j < i + k; j++) e += x[j] * x[j]; l.push(10 * Math.log10(e / k)); }
  l.sort((a, b) => a - b); const q = p => Math.round(l[Math.min(l.length - 1, Math.floor(l.length * p))] ?? -99); return { voice: q(0.9), noise: q(0.1) };
}
export function join(list) { const o = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of list) { o.set(a, i); i += a.length; } return o; }
