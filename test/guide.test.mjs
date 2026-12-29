import { loadGuide, guided, guarded, plainPath, wordsOf } from '../js/guide.js';
import { load, level } from '../js/check.js';
import { SHORTS } from '../js/terms.js';
import { prepare, clearly } from '../js/suggest.js';
import { readFileSync } from 'fs';
let bad = 0; const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('FAILED', name, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };
const at = p => new URL('../model/' + p, import.meta.url), info = JSON.parse(readFileSync(at('model.json'))), older = ['model-1.json', 'model-2.json', 'model-3.json'].map(f => JSON.parse(readFileSync(at(f)))), tokens = info.tokens, V = tokens.length, id = t => { const i = tokens.indexOf(t); if (i < 0) throw new Error('no piece ' + t); return i; };
const raw = readFileSync(at(info.guide.name)), g = loadGuide(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), lists = load(readFileSync(at('words.txt'), 'utf8')), drugs = prepare(lists.drugs);
is('size of the guide', raw.length, info.guide.size); older.forEach((m, i) => { const same = x => JSON.stringify(x[0]) === JSON.stringify(x[1]); is(`earlier model ${i + 1} uses the same guide and pieces`, [same([m.guide, info.guide]), same([m.tokens, tokens]), m.id !== info.id], [true, true, true]); });
// ---- the safety rules, with whole words as pieces
const words = ['<b>', '<s>', '</s>', '<u>'], piece = w => { let i = words.indexOf(w); if (i < 0) i = words.push(w) - 1; return i; };
const path = t => Int16Array.from(t.split('|').flatMap(w => (w.trim() ? [piece('▁' + w.trim()), piece('▁' + w.trim()), 0] : [0, 0, 0]))), text = p => wordsOf(p, words).map(w => w.s).join(' ');
const guard = (heard, guide) => { const r = guarded(path(heard), path(guide), words, level, w => w.length > 2 && SHORTS.has(w), (h, n) => clearly(h, n, drugs)); return [text(r.path), ...r.check.map(c => c.join(' > '))]; };
for (const [heard, guide, ...want] of [
  ['the|portt', 'the|port', 'the port'], ['colan', 'colon', 'colon'], // an ordinary correction
  ['5|cm', '5|mm', '5 cm', 'cm > cm'], ['one|gram', 'one|mg', 'one gram', 'gram > gram'], ['40|mg', '14|mg', '40 mg', '40 > 40'], // numbers and units stay as heard
  ['twice|daily', 'thrice|daily', 'twice daily', 'twice > twice'], ['hypotension', 'hypertension', 'hypotension', 'hypotension > hypotension'],
  ['left|side', 'right|side', 'left side', 'left > left'], ['no|clear', 'nu|clear', 'no clear', 'no > no'], ['not|seen', 'now|seen', 'not seen', 'not > not'],
  ['two|months', '2|months', '2 months'], ['third|February', '3rd|February', '3rd February'], // the same number, written in another way
  ['26|December', '26th|December', '26th December'], ['2026|December', '2026th|December', '2026 December'], // a day may get its ending, a year never
  ['R|hydrocele', 'Right|hydrocele', 'Right hydrocele', 'R > Right'], ['fo|cycles', 'four|cycles', 'four cycles', 'fo > four'], // used, and shown to the doctor
  ['the| |wound', 'the|4|wound', 'the wound'], // never a number out of nothing
  ['TKR|done', 'BKR|done', 'TKR done', 'TKR > TKR'], ['Augmentin|given', 'argument|given', 'Augmentin given', 'Augmentin > Augmentin'],
  ['sufriazon|1|g', 'ceftriaxone|1|g', 'ceftriaxone 1 g', 'sufriazon > ceftriaxone'], ['levoced', 'levophed', 'levoced'], ['captriomycin', 'daptomycin', 'captriomycin'], // a drug name only when no other sounds as close
  ['colon', 'kolonn', 'colon'], // never a real word into one that is in no list
]) is(`${heard} / ${guide}`, guard(heard, guide), want);
is('clear drug names', [['sufriazon', 'ceftriaxone'], ['Salbutamor', 'salbutamol'], ['Dclofenac', 'diclofenac'], ['ore', 'omez'], ['levoced', 'levophed'], ['gabapent', 'gabapentin']].map(([a, b]) => clearly(a, b, drugs)), [true, true, true, false, false, false]);
// ---- reading: each frame has one likely piece, and sometimes a second one
const sounds = list => { const lp = new Float32Array(list.length * 2 * V).fill(-14); list.forEach((c, i) => { const o = i * 2 * V, q = (i * 2 + 1) * V; for (const [t, p] of Object.entries(c)) lp[o + id(t)] = Math.log(p); lp[q] = -0.001; }); return [lp, list.length * 2]; };
const spell = p => { let s = '', q = -1; for (const v of p) { if (v !== q && v > 3) s += tokens[v]; q = v; } return s.replace(/▁/g, ' ').trim(); };
const cut = w => { const out = []; for (let s = '▁' + w; s;) { let n = s.length; while (n && !tokens.includes(s.slice(0, n))) n--; if (!n) throw new Error('cannot spell ' + w); out.push(s.slice(0, n)); s = s.slice(n); } return out; }, say = t => t.split(' ').flatMap(cut).map(p => ({ [p]: 0.98 }));
for (const t of ['Patient placed in supine position', 'Skin closed with 3-0 Ethilon', 'Drain placed in the pelvis']) { const [lp, T] = sounds(say(t)); is('clear speech stays: ' + t, spell(guided(g, lp, T, V, { weight: 0.4, bonus: 1 })), t); is('the plain path: ' + t, spell(plainPath(lp, T, V)), t); }
{ const [lp, T] = sounds([]); is('silence', spell(guided(g, lp, T, V)), ''); }
{ // digits: the guide must not prefer one number to another
  const say10 = ['▁1', '▁2', '▁3', '▁4', '▁5'].filter(t => tokens.includes(t)); for (const a of say10) for (const b of say10) if (a !== b) { const [lp, T] = sounds([...say('Injection given'), { [a]: 0.52, [b]: 0.46 }, ...say('mg')]); const r = spell(guided(g, lp, T, V, { weight: 0.4, bonus: 1 })); if (!r.includes(a.slice(1)) || r.includes(b.slice(1))) { bad++; console.log('FAILED number', a, b, r); } }
}
console.log(bad ? bad + ' guide tests FAILED' : 'all guide tests pass'); process.exit(bad ? 1 : 0);
