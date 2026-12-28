// Points out what the doctor should look at: drug names, and words that are in neither the English nor the medical list.
let known = null, drugs = null;
export function load(text) { const [a, b] = text.split('\n'); known = new Set(a.split(' ')); drugs = new Set(b.split(' ')); return known; }
const parts = w => w.toLowerCase().replace(/['’]s$/, '').split(/['’]/).filter(Boolean);
export const isDrug = w => !!drugs && w.toLowerCase().split(/[^a-z]+/).some(p => drugs.has(p));
export const isKnown = w => !known || parts(w).every(p => known.has(p) || drugs.has(p) || /^[ai]$/.test(p));
// Returns each word to look at once: { word, at, drug }.
export function doubts(text, mine = [], fine = []) {
  if (!known) return []; const own = new Set(mine.flatMap(t => t.toLowerCase().split(/[^a-z]+/))), seen = new Set(fine.map(w => w.toLowerCase())), out = [];
  for (const m of text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)?/g)) {
    const w = m[0], k = w.toLowerCase(), drug = isDrug(w); if (seen.has(k) || (!drug && (own.has(k) || isKnown(w)))) continue;
    if (!drug && w.length === 1 && (/^x$/i.test(w) || /\d\s?$/.test(text.slice(Math.max(0, m.index - 2), m.index)) || /^[A-Z]$/.test(w))) continue; // units such as 1 g, and initials
    seen.add(k); out.push({ word: w, at: m.index, drug });
  }
  return out;
}
