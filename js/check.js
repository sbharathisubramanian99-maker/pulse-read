// Points out what the doctor should look at: drug names, and words that are in neither the English nor the medical list.
import { SHORTS, PORTS } from './terms.js';
let common = null, known = null, drugs = null;
// The lines of words.txt: words common in medical notes (medical, everyday), other words (medical, everyday), drugs (in common use, others).
export function load(text) {
  const L = text.trim().split('\n').map(l => l.split(' ')); common = new Set([...L[0], ...L[1]]); known = new Set([...common, ...L[2], ...L[3]]); drugs = new Set([...L[4], ...L[5]]);
  return { first: [...L[4], ...L[0]], rest: [...L[2], ...L[5]], drugs: [...L[4], ...L[5]], plain: [...L[1], ...L[3]] }; // for suggestions
}
// Stages and TNM codes are not words: stage IIB, FIGO IB2, ypT2N1aM0.
const CODE = /\b(?:stages?|FIGO|AJCC|to|and|or) (?:I{1,3}|IV)[A-D]?[1-3]?\b|\b[acpry]{0,2}T(?:is|[0-4X])[a-d]?(?:N[0-3X][a-c]?)?(?:M[01X][a-c]?)?\b/g;
const parts = w => w.toLowerCase().replace(/['’]s$/, '').split(/['’]/).filter(Boolean);
export const isDrug = w => !!drugs && w.toLowerCase().split(/[^a-z]+/).some(p => drugs.has(p));
const one = p => (p.length > 5 && /ies$/.test(p) && known.has(p.slice(0, -3) + 'y')) || (p.length > 5 && /[^s]s$/.test(p) && known.has(p.slice(0, -1))); // a plural of a known word
export const isKnown = w => !known || SHORTS.has(w) || parts(w).every(p => known.has(p) || drugs.has(p) || /^[ai]$/.test(p) || one(p));
// How strongly a word is protected from being replaced: 3 drug name, 2 short form or common in medical notes, 1 any other real word, 0 not a word.
export const level = w => !known ? 2 : isDrug(w) ? 3 : SHORTS.has(w) || parts(w).every(p => common.has(p)) ? 2 : isKnown(w) ? 1 : 0;
// Returns each word to look at once: { word, at, drug, guess }. guesses: what the app chose by sound, so the doctor should confirm it.
export function doubts(text, mine = [], fine = [], guesses = []) {
  if (!known) return []; const own = new Set(mine.flatMap(t => t.toLowerCase().split(/[^a-z]+/))), seen = new Set(fine.map(w => w.toLowerCase())), out = [];
  const codes = [...text.matchAll(CODE)];
  for (const m of text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)?/g)) {
    if (codes.some(c => m.index >= c.index && m.index < c.index + c[0].length)) continue; const w = m[0], k = w.toLowerCase(), drug = isDrug(w); if (seen.has(k) || (!drug && (own.has(k) || isKnown(w)))) continue;
    if (!drug && w.length === 1 && (/^x$/i.test(w) || /\d\s?$/.test(text.slice(Math.max(0, m.index - 2), m.index)) || /^[A-Z]$/.test(w))) continue; // units such as 1 g, and initials
    seen.add(k); out.push({ word: w, at: m.index, drug });
  }
  for (const m of text.matchAll(/(\d+(?:\.\d+)?) ?mm\b(?=(?: (?!(?:near|from|the|at|to|of|below|above|away|through|via|in|on|for|with)\b)[a-z]+){0,3} (?:ports?|trocars?)\b)/gi)) { const k = m[0].toLowerCase(); if (!PORTS.has(+m[1]) && !seen.has(k)) { seen.add(k); out.push({ word: m[0], at: m.index }); } }
  // What was chosen by sound; its first letter may be a capital in the note.
  for (const g of new Set(guesses)) { const at = text.search(new RegExp(`(?<![A-Za-z]${/^\d/.test(g) ? '|\\d[.-]?' : ''})${/^[A-Za-z]/.test(g) ? `[${g[0].toLowerCase()}${g[0].toUpperCase()}]` : ''}${g.slice(/^[A-Za-z]/.test(g) ? 1 : 0).replace(/[^A-Za-z0-9 ]/g, '\\$&')}(?![A-Za-z]${/\d$/.test(g) ? '|[.-]?\\d' : ''})`)); if (at >= 0 && !seen.has(g.toLowerCase())) { seen.add(g.toLowerCase()); out.push({ word: text.substr(at, g.length), at, guess: true }); } }
  return out;
}
