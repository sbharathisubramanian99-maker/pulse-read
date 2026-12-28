// Reads the model's sounds with a sense of what doctors usually write, so that "no clear sclerotic cataract" becomes "nuclear sclerotic cataract".
// The guide is a table of how often each word piece follows the ones before it. All digits count as one symbol, so it can never prefer one number to another.
const imul = Math.imul, mix = h => { h ^= h >>> 16; h = imul(h, 0x85ebca6b); h ^= h >>> 13; h = imul(h, 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; }, add = (h, k) => imul(h ^ k, 0x01000193), DIGIT = k => k === 2 || k === 3;
export function loadGuide(buffer) {
  const h = new Uint32Array(buffer, 0, 4); if (h[0] !== 0x314d4c50) throw new Error('The language guide is damaged');
  return { N: h[1], size: h[2], canon: new Uint16Array(buffer, 16, 512), T: new Uint32Array(buffer, 1040, h[2]) };
}
const seek = (g, h) => { const f = mix(h ^ 0x9e3779b9) >>> 16; for (let i = Math.floor((mix(h) * g.size) / 4294967296); ; i = i + 1 === g.size ? 0 : i + 1) { const v = g.T[i]; if (!v) return 0; if (v >>> 16 === f) return v; } };
// What came before: the last pieces, and the price of falling back to a shorter memory.
function memory(g, c) { const fall = new Float64Array(g.N); let h = 0x811c9dc5 | 0; for (let j = 1; j <= c.length; j++) { h = add(h, c[c.length - j]); const v = seek(g, h); if (!v) break; fall[j] = ((v & 255) - 160) / 24; } return { c, fall }; }
function chance(g, m, k) { // natural log of the probability of piece k
  const { c, fall } = m; let h = add(0x811c9dc5 | 0, k), v = seek(g, h), p = v ? -(((v >>> 8) & 255) - 1) / 16 : -14, n = 0;
  if (v) for (let j = 1; j <= c.length; j++) { h = add(h, c[c.length - j]); v = seek(g, h); if (!v) break; p = -(((v >>> 8) & 255) - 1) / 16; n = j; }
  for (let j = n + 1; j <= c.length; j++) p += fall[j]; return p;
}
const plus = (a, b) => (a < b ? (a < b - 30 ? b : b + Math.log1p(Math.exp(a - b))) : b < a - 30 || b === -Infinity ? a : a + Math.log1p(Math.exp(b - a)));

// lp: log probabilities, T frames of V pieces. Returns the piece of each frame, 0 where nothing is said.
export function guided(g, lp, T, V, { weight = 0.5, bonus = 1, beam = 14, top = 10, cut = 9, span = 14 } = {}) {
  const root = { v: 0, up: null, lm: 0, mem: memory(g, [1]), kids: null }, NO = -Infinity; let L = [{ n: root, b: 0, e: NO }];
  const child = (n, v) => {
    const kids = (n.kids ||= new Map()); let k = kids.get(v); if (k) return k; const q = g.canon[v], c = n.mem.c;
    if (DIGIT(q) && DIGIT(c[c.length - 1])) k = { v, up: n, lm: n.lm, mem: n.mem, kids: null };
    else k = { v, up: n, lm: n.lm + weight * chance(g, n.mem, q) + bonus, mem: null, c: c.length < g.N - 1 ? [...c, q] : [...c.slice(1), q], kids: null };
    kids.set(v, k); return k;
  };
  for (let t = 0; t < T; t++) {
    const o = t * V; let m = NO; for (let v = 4; v < V; v++) if (lp[o + v] > m) m = lp[o + v]; const quiet = plus(plus(lp[o], lp[o + 1]), plus(lp[o + 2], lp[o + 3])), best = Math.max(m, quiet);
    let C = []; if (m > best - cut) { for (let v = 4; v < V; v++) if (lp[o + v] > best - cut) C.push(v); if (C.length > top) C = C.sort((a, b) => lp[o + b] - lp[o + a]).slice(0, top); }
    if (!C.length) { for (const h of L) { h.b = plus(h.b, h.e) + quiet; h.e = NO; } continue; }
    const next = new Map(), get = n => { let h = next.get(n); if (!h) next.set(n, (h = { n, b: NO, e: NO })); return h; };
    for (const h of L) {
      const all = plus(h.b, h.e), s = get(h.n); s.b = plus(s.b, all + quiet); if (h.n.v) s.e = plus(s.e, h.e + lp[o + h.n.v]);
      h.n.mem ||= memory(g, h.n.c);
      for (const v of C) { const p = v === h.n.v ? h.b : all; if (p === NO) continue; const k = get(child(h.n, v)); k.e = plus(k.e, p + lp[o + v]); }
    }
    L = [...next.values()]; let hi = NO; for (const h of L) { h.s = plus(h.b, h.e) + h.n.lm; if (h.s > hi) hi = h.s; }
    L = L.filter(h => h.s > hi - span); if (L.length > beam) L = L.sort((x, y) => y.s - x.s).slice(0, beam);
  }
  let win = L[0], hi = NO; for (const h of L) { const s = plus(h.b, h.e) + h.n.lm; if (s > hi) { hi = s; win = h; } }
  const y = []; for (let n = win.n; n.up; n = n.up) y.push(n.v); return align(lp, T, V, y.reverse());
}
// The best place for each piece.
export function align(lp, T, V, y) {
  const S = 2 * y.length + 1, X = -1e30, path = new Int16Array(T), from = new Uint8Array(T * S); let a = new Float64Array(S).fill(X), b = new Float64Array(S); if (!y.length) return path;
  for (let t = 0; t < T; t++) {
    const o = t * V, quiet = Math.max(lp[o], lp[o + 1], lp[o + 2], lp[o + 3]);
    for (let s = 0; s < S; s++) { let m = t ? a[s] : s < 2 ? 0 : X, f = 0; if (t && s && a[s - 1] > m) { m = a[s - 1]; f = 1; } if (t && s > 1 && s & 1 && y[s >> 1] !== y[(s >> 1) - 1] && a[s - 2] > m) { m = a[s - 2]; f = 2; } b[s] = m + (s & 1 ? lp[o + y[s >> 1]] : quiet); from[t * S + s] = f; }
    [a, b] = [b, a];
  }
  for (let t = T - 1, s = a[S - 1] >= a[S - 2] ? S - 1 : S - 2; t >= 0; t--) { path[t] = s & 1 ? y[s >> 1] : 0; s -= from[t * S + s]; }
  return path;
}

// The words of a path, with the first and last frame of each.
export function wordsOf(path, tokens) {
  const out = []; let q = -1;
  path.forEach((v, t) => { if (v !== q && v > 3) { if (tokens[v][0] === '▁' || !out.length) out.push({ s: tokens[v].replace(/▁/g, ''), a: t, z: t }); else { const w = out[out.length - 1]; w.s += tokens[v]; w.z = t; } } else if (v === q && v > 3) out[out.length - 1].z = t; q = v; });
  return out;
}
export const plainPath = (lp, T, V) => { const p = new Int16Array(T); for (let t = 0; t < T; t++) { const o = t * V; let b = 0; for (let v = 1; v < V; v++) if (lp[o + v] > lp[o + b]) b = v; p[t] = b; } return p; };
// Numbers, units, left and right, no and not, drug names and short forms such as TKR stay as they were heard: where the guide would change one, its version is dropped
// and the doctor is asked to check the place. Where it writes such a word and none was heard, the doctor is asked, too. A name that is not in the lists stays as heard.
// sure(heard, drug): may this drug name be written for these letters? Otherwise the letters stay, and the app suggests names when the doctor taps them.
const NUMBER = {}, UNIT = { gm: 'g', gms: 'g', gram: 'g', grams: 'g', milligram: 'mg', milligrams: 'mg', microgram: 'mcg', micrograms: 'mcg', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml', milliliters: 'ml', centimetre: 'cm', centimetres: 'cm', centimeter: 'cm', centimeters: 'cm', millimetre: 'mm', millimetres: 'mm', millimeter: 'mm', millimeters: 'mm', unit: 'units', percent: '%' };
'zero one two three four five six seven eight nine ten eleven twelve'.split(' ').forEach((w, i) => (NUMBER[w] = String(i))); 'first second third fourth fifth sixth seventh eighth ninth tenth'.split(' ').forEach((w, i) => (NUMBER[w] = String(i + 1)));
const WORDS = 'left right bilateral no not nil none without negative positive normal abnormal upper lower anterior posterior medial lateral superior inferior proximal distal benign malignant once twice thrice daily weekly hourly half double fifteen twenty thirty forty fifty sixty hundred thousand mg mcg g ml kg cm mm iu units'.split(' ');
const MARK = new RegExp(`\\d+(?:[.:/]\\d+)*|%|(?<![a-z])(?:hypo|hyper|supra|infra|abduct|adduct|increas|decreas|(?:${[...WORDS, ...Object.keys(NUMBER), ...Object.keys(UNIT)].join('|')})(?![a-z]))`, 'g');
const bare = w => w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9%]+$/g, ''), show = W => W.map(w => w.s).join(' ').replace(/\{[^}]*(?:\}|$)|[^{]*\}/g, ' ').replace(/ +/g, ' ').trim().replace(/[.,;:]+$/, ''), same = (x, y) => x.join(' ') === y.join(' ');
const marks = t => (t.toLowerCase().match(MARK) || []).map(w => NUMBER[w] ?? UNIT[w] ?? w);
export function guarded(heard, path, tokens, level = () => 1, short = () => false, sure = () => true) {
  const A = wordsOf(heard, tokens), B = wordsOf(path, tokens), out = Int16Array.from(path), check = []; let i = 0, j = 0;
  const facts = W => { const b = W.map(w => bare(w.s)); return { words: b, marks: marks(show(W)), drugs: b.filter(w => w && level(w) === 3), short: W.map(w => w.s.replace(/[.,;:]+$/, '')).filter(short), odd: b.filter(w => (/^[a-z'-]{2,}$/.test(w) && !level(w)) || /^[b-hj-z]$/.test(w) || /\d{3}(?:st|nd|rd|th)$/.test(w)).length }; };
  while (i < A.length || j < B.length) { // groups of words that share a piece of time
    const from = Math.min(A[i]?.a ?? 1e9, B[j]?.a ?? 1e9), i0 = i, j0 = j; let to = from;
    for (let more = true; more;) { more = false; while (i < A.length && A[i].a <= to) { to = Math.max(to, A[i++].z); more = true; } while (j < B.length && B[j].a <= to) { to = Math.max(to, B[j++].z); more = true; } }
    const wa = A.slice(i0, i), wb = B.slice(j0, j); if (same(wa.map(w => w.s), wb.map(w => w.s))) continue;
    const a = facts(wa), b = facts(wb), kept = same(a.marks, b.marks) && a.drugs.every(w => b.drugs.includes(w)) && a.short.every(w => b.short.includes(w));
    const fresh = b.drugs.filter(w => !a.drugs.includes(w)), said = a.words.filter(w => !b.words.includes(w)).join(''), may = kept ? !(b.odd && b.odd >= a.odd) : wa.length > 0 && !a.marks.length && !a.drugs.length && !a.short.length; // never a number out of nothing
    if (may && fresh.every(w => sure(said, w))) { if (!kept || fresh.length) check.push([show(wa), show(wb)]); continue; }
    if (!kept || (may && !a.odd)) check.push([show(wa), show(wa)]);
    for (let t = from; t <= to; t++) out[t] = heard[t] > 3 ? heard[t] : 0;
  }
  return { path: out, check: check.filter(c => c[1]) };
}
