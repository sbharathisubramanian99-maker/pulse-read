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
  constructor(rate, { pause = 0.7, max = 20, lead = 0.3 } = {}) {
    this.rate = rate; this.n = Math.round(rate * 0.03); this.pauseN = Math.round(pause / 0.03);
    this.maxN = Math.round(max / 0.03); this.leadN = Math.round(lead / 0.03);
    this.rest = new Float32Array(0); this.w = []; this.lv = []; this.floor = 0.003; this.on = false; this.quiet = 0; this.loud = 0; this.level = 0;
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
    const speech = r > Math.max(this.floor * 3, 0.004);
    this.floor += (r < this.floor ? 0.2 : speech ? 0.0005 : 0.02) * (r - this.floor);
    this.w.push(f); this.lv.push(r);
    if (!this.on) {
      this.loud = speech ? this.loud + 1 : 0;
      if (this.loud >= 3) { this.on = true; this.quiet = 0; }
      else if (this.w.length > this.leadN + 3) { this.w.shift(); this.lv.shift(); }
      return null;
    }
    this.quiet = speech ? 0 : this.quiet + 1;
    if (this.quiet >= this.pauseN) { const keep = this.w.length - this.quiet + 8, o = this.cut(Math.min(keep, this.w.length), false); this.w = this.w.slice(-this.leadN); this.lv = this.lv.slice(-this.leadN); return o; }
    if (this.w.length >= this.maxN) { // no pause for a long time: cut at the quietest moment of the last 5 s
      let at = this.w.length - 1; for (let k = at; k > this.w.length - 165; k--) if (this.lv[k] < this.lv[at]) at = k;
      return this.cut(at, true);
    }
    return null;
  }
  cut(at, stay) {
    const o = join(this.w.slice(0, at)); this.w = this.w.slice(at); this.lv = this.lv.slice(at);
    this.on = stay; this.quiet = 0; this.loud = 0; return o;
  }
  end() { const o = this.on ? join([...this.w, this.rest]) : null; this.w = []; this.lv = []; this.rest = new Float32Array(0); this.on = false; this.loud = 0; return o; }
}
export function join(list) { const o = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of list) { o.set(a, i); i += a.length; } return o; }
