// Suggests the right medical word for one that was misheard, by how alike the two sound. It only suggests: the doctor chooses.
const SOFT = [['ph', 'f'], ['ck', 'k'], ['qu', 'kw'], ['tion', 'shan'], ['sch', 'sk'], ['th', 't'], ['gh', 'g'], ['ae', 'e'], ['oe', 'e'], ['x', 'ks'], ['y', 'i'], ['j', 'g'], ['z', 's'], ['w', 'v']];
export function sound(w) { // a rough spelling of how a word sounds
  let s = w.toLowerCase().replace(/[^a-z]/g, '').replace(/c(?=[eiy])/g, 's').replace(/^x/, 's'); for (const [a, b] of SOFT) s = s.split(a).join(b);
  return s.replace(/c/g, 'k').replace(/(.)\1+/g, '$1').replace(/e$/, '');
}
const V = 'aeiou', NEAR = ['bpvf', 'td', 'kg', 'sh', 'mn', 'lr'], vowel = c => V.includes(c);
const swap = (a, b) => (a === b ? 0 : vowel(a) && vowel(b) ? 0.3 : NEAR.some(g => g.includes(a) && g.includes(b)) ? 0.5 : 1), drop = c => (vowel(c) || c === 'h' ? 0.45 : 0.9);
export function distance(a, b, stop = 99) {
  let p = new Float64Array(b.length + 1); for (let j = 1; j <= b.length; j++) p[j] = p[j - 1] + drop(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    const q = new Float64Array(b.length + 1); q[0] = p[0] + drop(a[i - 1]); let low = q[0];
    for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j - 1] + swap(a[i - 1], b[j - 1]), p[j] + drop(a[i - 1]), q[j - 1] + drop(b[j - 1])); if (q[j] < low) low = q[j]; }
    if (low > stop) return 99; p = q;
  }
  return p[b.length];
}
// Does this drug name sound like what was heard, and no other drug name just as much? Then it may be written, and the doctor confirms it.
export function clearly(heard, name, drugs, most = 0.35) {
  const h = sound(heard), k = sound(name), far = q => distance(h, q) / Math.max(h.length, q.length, 1), d = far(k); if (h.length < 3 || d > most) return false;
  return !drugs.some(({ key: q }) => q !== k && Math.abs(q.length - h.length) < 6 && far(q) < d);
}
// list: [{ word, key, plus }]. plus puts words that are used more often first. Returns the closest words, best first.
export const prepare = (words, plus = 0) => words.map(word => ({ word, key: sound(word), plus }));
export function closest(word, list, count = 4, most = 0.5) {
  const k = sound(word), best = []; if (k.length < 3) return [];
  for (const c of list) { const n = Math.max(k.length, c.key.length), off = Math.abs(c.key.length - k.length); if (off > 5 || off * 0.45 > most * n) continue; const d = distance(k, c.key, 1.24 * most * n) / n; if (d < most) best.push([d - c.plus, c.word]); }
  return [...new Set(best.sort((x, y) => x[0] - y[0]).map(x => x[1]))].slice(0, count);
}
