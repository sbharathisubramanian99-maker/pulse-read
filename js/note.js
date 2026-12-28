import { append } from './commands.js';
// The ready-made templates. The doctor can change them, and add more, in the Templates section.
export const FIRST = [
  { name: 'Operation note', headings: ['Diagnosis', 'Procedure', 'Surgeon', 'Anaesthesia', 'Position', 'Incision', 'Findings', 'Steps', 'Blood loss', 'Drains', 'Closure', 'Complications', 'Post-op orders'] },
  { name: 'OPD note', headings: ['Diagnosis', 'History', 'Complaints', 'Advice'] },
];
export const unique = L => L.filter((h, i) => L.findIndex(x => x.toLowerCase() === h.toLowerCase()) === i);
// Headings as the doctor wrote them: one on each line, or separated by commas.
export const tidy = text => unique(text.split(/[\n,;]+/).map(h => h.split(':')[0].trim().replace(/^(?:\d+[.)]|[-•*])\s*/, '').replace(/\s+/g, ' ').slice(0, 60).replace(/[\s.\-–]+$/, '')).filter(h => /\p{L}/u.test(h)).map(h => h[0].toUpperCase() + h.slice(1)));

// A heading is a line that starts with its name and a colon. old: headings that were removed, but can still be in earlier notes.
let templates, known, LINE;
export function use(list, old = []) {
  templates = list; known = unique([...list.flatMap(t => t.headings), ...FIRST.flatMap(t => t.headings), ...old]);
  LINE = new RegExp(`^(${[...known].sort((a, b) => b.length - a.length).map(h => h.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&')).join('|')}):`, 'gim');
}
use(FIRST);
export const all = () => templates, headings = () => unique(templates.flatMap(t => t.headings));
export const template = name => (templates.find(t => t.name === name)?.headings || []).map(h => h + ': ').join('\n');
export const untouched = text => !text.replace(LINE, '').trim(); // nothing written yet
export const find = text => [...text.matchAll(LINE)].map(m => ({ name: known.find(h => h.toLowerCase() === m[1].toLowerCase()), at: m.index, from: m.index + m[0].length }));
const end = (text, list, i) => { let z = i + 1 < list.length ? list[i + 1].at : text.length; while (z > list[i].from && text[z - 1] === '\n') z--; return z; };
const place = (text, list, i) => { const z = end(text, list, i); return z === list[i].from ? { text: text.slice(0, z) + ' ' + text.slice(z), at: z + 1, name: list[i].name } : { text, at: z, name: list[i].name }; };

// Goes to the end of a heading's text. A heading that is not in the note yet is added in its usual place.
export function go(text, name) {
  let list = find(text), i = list.findIndex(h => h.name === name);
  if (i < 0) {
    const used = T => T.filter(h => list.some(x => x.name === h)).length, order = [...templates, ...FIRST].map(t => t.headings).filter(T => T.includes(name)).sort((a, b) => used(b) - used(a))[0] || [];
    const later = list.find(h => order.indexOf(h.name) > order.indexOf(name)), at = later ? later.at : text.trimEnd().length;
    text = later ? `${text.slice(0, at)}${name}: \n${text.slice(at)}` : `${text.slice(0, at)}${at ? '\n' : ''}${name}: `;
    list = find(text); i = list.findIndex(h => h.name === name);
  }
  return place(text, list, i);
}
// Goes to the next (1) or previous (-1) heading. Returns null when the note has no headings.
export function step(text, at, by) {
  const list = find(text); if (!list.length) return null;
  let i = -1; list.forEach((h, k) => { if (h.at <= at) i = k; });
  return place(text, list, Math.max(0, Math.min(list.length - 1, i + by)));
}
// Adds one spoken piece in place of text[from..to]. Numbering and capitals begin again under each heading.
export function write(text, from, to, item) {
  const before = text.slice(0, from), after = text.slice(to), h = find(before).pop(), head = before.slice(0, h ? h.from : 0); let part = before.slice(head.length); if (h && !part) part = ' ';
  const out = head + (h && item.c === 'point' && !part.trim() ? '\n1. ' : append(part, item));
  return { text: out + (/^[^\s.,;:!?)]/.test(after) && /\S$/.test(out) ? ' ' : '') + after, at: out.length };
}
export const section = (text, at) => find(text).filter(h => h.at <= at).pop()?.name || '';
// Where to begin in a note that is opened: its first empty heading, or the end.
export function begin(text) { const list = find(text), i = list.findIndex((h, k) => !text.slice(h.from, end(text, list, k)).trim()); return i < 0 ? text.length : end(text, list, i); }
export function title(text) {
  const rows = text.split('\n').map(r => r.trim()).filter(Boolean), body = r => r.replace(LINE, '').trim(), named = h => body(rows.find(r => r.toLowerCase().startsWith(h) && body(r)) || '');
  return (named('procedure:') || named('diagnosis:') || rows.map(body).find(Boolean) || 'Empty note').slice(0, 90);
}
