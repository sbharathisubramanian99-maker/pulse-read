// "Bladder traculated": what is not a word at all is usually a medical word that was heard badly. When one real word is clearly
// the closest, by its letters and by its sound, the app writes that word and asks the doctor to check it. All others stay as heard.
import { compile, find } from './terms.js';
import { closest, sound, distance, clearly } from './suggest.js';

const DOSE = /^\d+(?:[.,/]\d+)*(?:mg|mcg|g|gm|ml|iu|units?)?[.,]?$/i, FORM = /^(?:tablets?|tab|injections?|inj|capsules?|cap|syrup|syp|ointment|cream|gel|drops?|infusion|suspension)[.,]?$/i;
const far = (a, b) => { const x = sound(a), y = sound(b); return distance(x, y) / Math.max(x.length, y.length, 1); };
// words: what was heard, with first and last frame (see find). pool: medical words and drug names, plain(): everyday words, all made with prepare().
// An everyday word is never written, but when one is just as close, the word stays as heard. Returns [heard, written] for each repaired word.
export function repair(words, lp, T, V, tokens, { level, pool, drugs, plain = () => [], least = 7, near = 0.125, drug = 0.085, each = 1.35, margin = 3 }) {
  const out = [];
  words.forEach((w, i) => {
    const s = w.s.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ''); if (s.length < least || !/^[A-Za-z]+$/.test(s) || level(s)) return;
    if (!closest(s, pool, 1, near + 0.001).length) return; const L = closest(s, pool, 16, 0.36), also = new Set(closest(s, plain(), 6, 0.3).filter(w => !L.includes(w))); L.push(...also); // most have no close word: that is found out quickly
    const from = Math.max(0, (words[i - 1]?.z ?? -1) - 2), to = Math.min(T, (words[i + 1]?.a ?? T) + 2), cost = {};
    for (const h of find(compile(tokens, L, true), lp.subarray(from * V, to * V), to - from, V, tokens, 40).hits) { const k = h.term.write; if (!(k in cost) || h.cost < cost[k]) cost[k] = h.cost; }
    const [a, b] = Object.entries(cost).map(([word, c]) => ({ word, c, d: far(s, word) })).map(x => ({ ...x, all: x.c + 30 * x.d })).sort((x, y) => x.all - y.all); if (!a || also.has(a.word)) return;
    const isDrug = level(a.word) === 3, place = DOSE.test(words[i + 1]?.s || '') || FORM.test(words[i - 1]?.s || ''); // where a drug name stands, only a drug name may be written
    if (a.d > (isDrug ? drug : near) || a.c > each * s.length || (b && b.all - a.all < margin) || (isDrug ? !clearly(s, a.word, drugs) : place)) return;
    out.push([s, /^[A-Z][a-z]/.test(s) ? a.word[0].toUpperCase() + a.word.slice(1) : a.word]);
  });
  return out;
}
