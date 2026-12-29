import { parse, append, polish } from './commands.js';
import { FIRST, use, all, headings, tidy, unique, template, untouched, go, step, begin, section, title, write } from './note.js';
import { load, doubts, isDrug, level } from './check.js';
import { listen } from './capture.js';
import * as db from './notes.js';
import { good } from './lock.js';
import { NEW, NAME, atOld } from './link.js';

const $ = id => document.getElementById(id), note = $('note'), wait = ms => new Promise(r => setTimeout(r, ms)), el = (tag, text, more) => Object.assign(document.createElement(tag), { textContent: text ?? '' }, more);
const LINES = [
  'Carcinoma left breast, comma, T2 N1 M0, comma, post neoadjuvant chemotherapy, full stop.',
  'Modified radical mastectomy with axillary dissection done, full stop, new line, two drains placed, full stop.',
  'PET CT done outside in December 2026 shows no residual disease, full stop. Sigmoid colon was healthy, full stop.',
  'Presented with LUTS, comma, D lap done, comma, planned for CRS and HIPEC, full stop.',
  'Total omentectomy and bilateral salpingo-oophorectomy done, comma, CC zero achieved, full stop.',
  'Injection ceftriaxone one gram IV twice daily, comma, injection pantoprazole forty milligrams IV once daily, full stop.',
  'Moderately differentiated squamous cell carcinoma, comma, margins free, comma, stage two B, full stop.',
  ['Say these three commands, with a short stop after each one:', 'Next section. Go to findings. Delete that.'],
  'Tablet Pantocid forty milligrams once daily, comma, tablet Dolo six fifty thrice daily, comma, review on twelfth January 2027, full stop.',
  'Hepaticojejunostomy done, comma, haemostasis achieved, comma, abdomen closed in layers over a drain, full stop.',
  ['If you can, read this one while other people talk near you:', 'Six cycles of paclitaxel and carboplatin completed, comma, planned for interval cytoreduction, full stop.']];
const NAMES = { next: 'Next section', prev: 'Previous section', undo: 'Delete that', stop: 'Stop dictation' };
const keep = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const HOLD = 'Hold the phone about one hand from your mouth.';
const status = (t, tip = '') => { $('status').textContent = t; $('tip').textContent = tip; $('tip').hidden = !tip; };
const isolated = !!self.crossOriginIsolated, cores = navigator.hardwareConcurrency || 2, facts = { result: [], waits: [] };
function fail(where, e) { const m = `${where}: ${e?.message || e}`; (facts.errors ||= []).push(m); status('Something went wrong. ' + m); report(); }
addEventListener('error', e => fail('page', e.message)); addEventListener('unhandledrejection', e => fail('page', e.reason));

// ---- the note: its text, where the next words go, undo and saving
let cur, home = 0, mine = keep.get('mine', []), at = [0, 0], past = [], last = ['', [0, 0]], burst = false, timer = 0, fixes = keep.get('fixes', []), words = keep.get('words', []);
const own = () => [...words, ...fixes.map(f => f.to)];
const blank = () => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: '', made: Date.now(), changed: Date.now(), copied: false });
const snap = () => { past.push(last); if (past.length > 100) past.shift(); };
function set(text, a, quiet) {
  note.value = text; at = [a, a]; home = a; last = [text, at]; burst = false;
  const part = a / (text.length || 1); note.scrollTop = part > 0.95 ? note.scrollHeight : note.scrollHeight * part - note.clientHeight / 2; if (!quiet) changed(); buttons();
}
function buttons() { const empty = untouched(note.value); $('start').hidden = !empty; for (const id of ['fix', 'copy']) $(id).hidden = empty; $('share').hidden = empty || !navigator.share; $('undo').hidden = empty && !past.length; $('undo').disabled = !past.length; look(); }
// Words to look at: ones that are not real words, ones chosen by sound, and every drug name.
function look() {
  const L = doubts(note.value, [...mine, ...own(), ...headings()], cur?.fine, cur?.guess), p = el('p'); $('look').hidden = !L.length;
  p.append('Check:', ...L.map(d => el('button', d.word, { onclick: () => openFix(d.word, [d.at, d.at + d.word.length], d) }))); $('look').replaceChildren(p);
}
fetch('model/words.txt').then(r => r.text()).then(t => { load(t); look(); }).catch(() => {});
function changed() { cur.text = note.value; cur.changed = Date.now(); cur.copied = false; clearTimeout(timer); timer = setTimeout(save, 400); }
async function save() {
  clearTimeout(timer); if (!timer) return; timer = 0; const n = { ...cur }; if (!cur.saved && untouched(n.text)) return; cur.saved = n.saved = true;
  try { await db.put(n); } catch (e) { fail('saving', e); status('This note could not be saved on the phone. Please copy it now.'); }
}
function show(n) { cur = n; past = []; keep.set('open', n.id); set(n.text, begin(n.text), true); }
function undo() { const p = past.pop(); if (p) set(p[0], p[1][0]); }
const caret = () => { if (document.activeElement === note && !live?.stopped) { at = [note.selectionStart, note.selectionEnd]; last = [note.value, at]; } };
document.addEventListener('selectionchange', caret); for (const e of ['select', 'keyup', 'click']) note.addEventListener(e, caret);
note.addEventListener('input', () => { if (!burst) { snap(); burst = true; } at = [note.selectionStart, note.selectionEnd]; last = [note.value, at]; changed(); buttons(); });
let away = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); stop(true); save(); renew(); } else if (away && Date.now() - away > 120000) lockNow(); }); addEventListener('pagehide', save);

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), mend = t => fixes.reduce((a, f) => a.replace(new RegExp(`(^|[^\\p{L}\\d])${esc(f.from)}(?![\\p{L}\\d])`, 'giu'), (_, b) => b + f.to), t);
// Puts one piece of recognised speech into the note, at the place the user chose.
function place(raw) {
  for (const x of parse(raw, headings())) {
    if (x.c === 'undo') { undo(); continue; } if (x.c === 'stop') { stop(); continue; }
    const v = note.value, to = x.c === 'next' ? step(v, at[0], 1) : x.c === 'prev' ? step(v, at[0], -1) : x.c?.startsWith('go:') ? go(v, x.c.slice(3)) : null;
    if (to) { snap(); set(to.text, to.at); where(); continue; } if (x.c === 'prev') continue;
    if (x.t || /^(line|para|point|next)$/.test(x.c)) snap();
    const r = write(v, at[0], at[1], x.t ? { t: mend(polish(x.t)) } : x.c === 'next' ? { c: 'para' } : x); set(r.text, r.at);
  }
}
// While speaking: the note before the pieces that can still change, those pieces, and the note as the app left it.
const here = () => [note.value, ...at].join('\u0000'), state = () => ({ text: note.value, at, home, past: [...past], last, guess: cur.guess, heard: cur.heard });
function back(s) { note.value = s.text; ({ at, home, last } = s); past = [...s.past]; cur.guess = s.guess; cur.heard = s.heard; }
function put(s) { for (const [a, raw] of s.guess || []) for (const b of new Set([raw, polish(raw).trim()])) { cur.guess = [...new Set([...(cur.guess || []), b])]; if (a && a !== b) cur.heard = { ...cur.heard, [b]: a }; } place(s.text); }
// What the app heard where it wrote this word.
const heardAs = word => { const w = word.toLowerCase(); return Object.entries(cur.heard || {}).find(([b]) => b.toLowerCase().split(/[^a-z0-9]+/).join(' ').match(new RegExp(`(^| )${esc(w)}($| )`)))?.[1]; };
function add(s) { if (live.mark !== here()) { live.edited ||= live.seq.length > 0; live.base = state(); live.seq = [s]; } else live.seq.push(s); put(s); live.mark = here(); } // after typing or moving the cursor, earlier pieces stay as they are
// A whole sentence was read again: write it in place of its pieces.
function better(m) {
  const L = live.seq, i = L.findIndex(s => s.n === m.ns[0]), shown = live.line === null && live.mode === 'pause'; if (i < 0 || m.ns.some((n, k) => L[i + k]?.n !== n) || (shown && live.mark !== here())) return;
  L.splice(i, m.ns.length, { n: m.ns[0], text: m.text, guess: m.guess, final: true }); if (!shown) return;
  back(live.base); while (L[0]?.final) { put(L.shift()); live.base = state(); } L.forEach(put); live.mark = here();
}
const spoken = raws => raws.flatMap(r => parse(r, headings())).reduce((a, x) => (NAMES[x.c] || x.c?.startsWith('go:') ? `${a}${a ? ' ' : ''}→ ${NAMES[x.c] || 'Go to ' + x.c.slice(3)}` : append(a, x.t ? { t: mend(polish(x.t)) } : x)), '');
function where() {
  if (!live || live.line !== null) return; const h = section(note.value, at[0]), pick = note.value.slice(...at).trim();
  status('Listening…', pick ? `Your words will replace “${pick.slice(0, 40)}”.` : h ? `Writing in: ${h}` : live.mode === 'pause' ? 'Words appear when you pause.' : 'Words appear after you tap Stop.');
}

$('undo').onclick = undo;
$('new').onclick = async () => { await save(); show(blank()); status('New note.'); };
const copied = async () => { cur.copied = true; timer ||= 1; await save(); };
async function copy(text, btn) { const was = btn.textContent; try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = was), 1800); return true; } catch { return false; } }
$('copy').onclick = async () => { if (await copy(note.value, $('copy'))) copied(); else { note.focus(); note.select(); status('Text selected. Now tap Copy on your phone’s menu.'); } };
$('share').onclick = async () => { try { await navigator.share({ text: note.value }); copied(); } catch (e) { if (e.name !== 'AbortError') status('Sharing did not work. Use Copy instead.'); } };

// ---- saved notes
let dropped = null; const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
async function fill() {
  let L = []; try { L = (await db.all()).filter(n => n.text.trim()); } catch (e) { fail('notes', e); }
  for (const n of await db.all().catch(() => [])) if (!n.text.trim() && n.id !== cur.id) db.remove(n.id);
  const q = $('find').value.trim().toLowerCase(); $('find').hidden = L.length < 6 && !q; const hit = L.filter(n => n.text.toLowerCase().includes(q));
  $('saved').replaceChildren(...hit.map(n => {
    const li = el('li'), b = el('button', '', { className: 'open' }), d = el('button', 'Delete'); b.append(el('b', title(n.text)), el('span', `${when(n.changed)} · ${n.copied ? 'Copied' : 'Not copied yet'}`));
    b.onclick = async () => { await save(); show((await db.get(n.id)) || n); $('notes').close(); status('Note opened.'); };
    d.setAttribute('aria-label', 'Delete ' + title(n.text)); d.onclick = async () => { await db.remove(n.id); dropped = n; $('gone').hidden = false; if (cur.id === n.id) show(blank()); fill(); }; li.append(b, d); return li;
  }));
  if (!hit.length) $('saved').append(el('li', q ? 'Nothing found.' : 'No saved notes yet.'));
}
$('list').onclick = async () => { await save(); $('find').value = ''; $('gone').hidden = true; await fill(); $('notes').showModal(); };
$('find').oninput = fill; $('notes-close').onclick = () => $('notes').close();
$('back').onclick = async () => { if (dropped) await db.put(dropped); dropped = null; $('gone').hidden = true; fill(); };

$('export').onclick = async () => { // all notes in one text file
  await save(); const L = (await db.all()).filter(n => n.text.trim()); if (!L.length) { $('filed').textContent = 'There is no saved note yet.'; return; }
  const f = new File([L.map(n => `${when(n.changed)}\n\n${n.text.trim()}\n`).join('\n----------\n\n')], `Pulse Read notes ${new Date().toLocaleDateString('en-CA')}.txt`, { type: 'text/plain' });
  try {
    if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = el('a', '', { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    $('filed').textContent = `${L.length} ${L.length > 1 ? 'notes' : 'note'} saved in one file. Anyone who has the file can read it.`;
  } catch (e) { if (e.name !== 'AbortError') $('filed').textContent = 'The file could not be saved. Copy the notes one by one.'; }
};

// ---- PIN lock
let tries = keep.get('tries', { n: 0, until: 0 }); const left = () => Math.max(0, Math.ceil((tries.until - Date.now()) / 1000));
// Checks a PIN. After five wrong ones there is a waiting time, which doubles each time.
async function tryPin(field, say, f) {
  if (left()) { say(`Too many wrong tries. Wait ${left()} seconds.`); return false; }
  say('Checking…'); const right = await f(field.value.trim()); field.value = '';
  tries = right ? { n: 0, until: 0 } : { n: tries.n + 1, until: tries.n > 3 ? Date.now() + Math.min(300, 30 * 2 ** (tries.n - 4)) * 1000 : 0 }; keep.set('tries', tries); say(right ? '' : left() ? `Wrong PIN. Wait ${left()} seconds.` : 'Wrong PIN. Try again.'); return right;
}
let passed = null;
function gate() { // nothing can be read or typed until the right PIN is given
  const g = $('gate'), say = t => { $('g-msg').textContent = t; }; $('g-pin').value = ''; say(''); $('g-wipe').hidden = true; $('g-forgot').hidden = false; g.showModal(); $('g-pin').focus();
  return new Promise(ok => { passed = () => { passed = null; g.close(); ok(); }; g.onclose = () => { if (passed) g.showModal(); };
    $('g-form').onsubmit = async e => { e.preventDefault(); const b = $('g-open'); b.disabled = true; const right = await tryPin($('g-pin'), say, db.unlock); b.disabled = false; if (right) passed?.(); else $('g-pin').focus(); };
    $('g-forgot').onclick = () => { say('Without the PIN nobody can open these notes. You can only delete them all and start again.'); $('g-forgot').hidden = true; $('g-wipe').hidden = false; };
    $('g-wipe').onclick = async () => { if (!confirm('Delete all notes on this phone? This cannot be undone.')) return; await db.wipe(); tries = { n: 0, until: 0 }; keep.set('tries', tries); pinForm(); passed?.(); };
  });
}
const reopen = async () => { let n = null; try { n = await db.get(keep.get('open', '')); } catch (e) { fail('notes', e); } show(n || blank()); };
async function lockNow() {
  if (passed || !(await db.hasPin().catch(() => false))) return; while (live) await wait(200); await save(); const id = cur.id;
  for (const d of document.querySelectorAll('dialog[open]')) d.close(); db.close(); dropped = null; $('saved').replaceChildren(); show(blank()); keep.set('open', id); await gate(); await reopen();
}
async function pinForm(msg = '') {
  const on = await db.hasPin().catch(() => false); $('p-label').textContent = on ? 'Your PIN' : 'New PIN, 4 to 8 numbers'; $('p-again').hidden = on; $('p-now').hidden = !on; $('p-do').textContent = on ? 'Turn off' : 'Turn on'; $('p-a').value = $('p-b').value = '';
  $('p-msg').textContent = msg || (on ? 'PIN lock is on.' : 'If you forget the PIN, nobody can bring your notes back.');
}
$('p-form').onsubmit = async e => {
  e.preventDefault(); const a = $('p-a').value.trim(), say = t => { $('p-msg').textContent = t; }, b = $('p-do'); if (b.disabled) return; b.disabled = true;
  try {
    if (await db.hasPin()) { if (await tryPin($('p-a'), say, db.check)) { await save(); await db.dropPin(); await pinForm('PIN lock is off.'); } }
    else if (!good(a)) say('Use 4 to 8 numbers.'); else if (a !== $('p-b').value.trim()) say('The two PINs are not the same.');
    else { say('Locking your notes…'); await save(); await db.setPin(a); await pinForm('PIN lock is on. The app asks for the PIN when you open it, and after 2 minutes away.'); }
  } catch (x) { fail('PIN', x); say('This did not work. Your notes are as they were.'); } b.disabled = false;
};
$('p-now').onclick = lockNow;

// ---- words it keeps mishearing
function listFixes() {
  const row = (text, drop) => { const li = el('li'), d = el('button', 'Remove', { onclick: () => { drop(); teach(); listFixes(); } }); d.setAttribute('aria-label', 'Remove ' + text); li.append(el('p', text), d); return li; };
  $('fixes').replaceChildren(...fixes.map(f => row(`${f.from} → ${f.to}`, () => { fixes = fixes.filter(x => x !== f); })));
}
const hears = () => ({ words: own(), more: headings().map(h => 'go to ' + h) }), teach = () => { keep.set('fixes', fixes); keep.set('words', words); worker?.postMessage({ type: 'words', ...hears() }); };
let pick = [0, 0];
function openFix(word, range, check) {
  const was = check && heardAs(word); pick = range; $('wrong').value = word; $('right').value = ''; $('okay').hidden = !check; $('fixmsg').textContent = check ? (was ? `The app heard “${was}” and wrote “${word}”. Is it what you said?` : check.guess ? 'The app was not sure here. Is it what you said?' : check.drug ? 'This is a drug name. Is it what you said?' : 'This does not look like a real word.') : 'Tip: select the wrong word in your note first.';
  listFixes(); $('maybe').hidden = true; if (word && ready) worker.postMessage({ type: 'ideas', word }); $('fixer').showModal(); if (!check) $($('wrong').value ? 'right' : 'wrong').focus();
}
$('fix').onclick = () => { const v = note.value.slice(...at), w = v.trim(), a = at[0] + v.length - v.trimStart().length; openFix(w.slice(0, 60), [a, a + w.length]); };
$('fixer-close').onclick = () => $('fixer').close();
$('okay').onclick = () => { const w = $('wrong').value.trim(); if (isDrug(w) || cur.guess?.some(g => g.toLowerCase() === w.toLowerCase())) cur.fine = [...(cur.fine || []), w]; else { mine = [...mine, w]; keep.set('mine', mine); } timer ||= 1; save(); $('fixer').close(); look(); };
$('fixform').onsubmit = e => {
  e.preventDefault(); const from = $('wrong').value.trim(), to = $('right').value.trim(), v = note.value, say = t => ($('fixmsg').textContent = t); if (!to) return say('Please write the right word in the second box.');
  if (!from) { const t = feed([...words, ...terms(to)]); $('fixer').close(); return status(t); }
  // A drug name, or a word that is common in medical notes, is changed only in this one place. Remembering it would silently change it in later notes.
  const parts = from.split(/\s+/), here = parts.some(w => isDrug(w) || /^(left|right|no|not|\d.*)$/i.test(w)) || (parts.length === 1 && level(from) >= 2); let [a, b] = pick;
  if (here) {
    if (v.slice(a, b).toLowerCase() !== from.toLowerCase()) { a = v.toLowerCase().indexOf(from.toLowerCase()); b = a + from.length; if (a < 0 || v.toLowerCase().indexOf(from.toLowerCase(), b) >= 0) return say(`Select “${from}” in your note first, so that the right one is changed.`); }
    snap(); set(v.slice(0, a) + to + v.slice(b), home <= a ? home : Math.max(a + to.length, home + to.length - from.length)); status(`Changed in this place only, because “${from}” is a common word.`);
  } else {
    fixes = [...fixes.filter(f => f.from.toLowerCase() !== from.toLowerCase()), { from, to }]; teach();
    const t = mend(v); if (t !== v) { snap(); set(t, mend(v.slice(0, home)).length); } look(); status(`Saved. “${from}” will now be written as “${to}”.`);
  }
  $('fixer').close();
};

// ---- the doctor's own words: medical terms, short forms and drug names
const terms = t => t.split(/[\n,;]+/).map(w => w.replace(/\s+/g, ' ').replace(/^[\s•*-]+|[\s.]+$/g, '')).filter(w => /[\p{L}\d].*[\p{L}\d]/u.test(w));
function feed(list) {
  const was = words.length; words = unique(list).slice(0, 500); teach(); look(); $('w-list').value = words.join('\n'); const drugs = words.filter(isDrug), n = words.length;
  return `Saved. ${n ? `The app now listens for your ${n} word${n > 1 ? 's' : ''}.` : was ? 'Your list is empty now.' : ''}${drugs.length ? ` For safety it does not listen for the drug names in your list. It suggests ${drugs[0]} when you tap a doubtful word.` : ''}`;
}
$('w-list').value = words.join('\n'); $('w-form').onsubmit = e => { e.preventDefault(); $('w-msg').textContent = feed(terms($('w-list').value)); };

// ---- templates: the doctor can change them and add more
let chosen = 0, gone = null; // the template in the form. all().length stands for a new one
function begins() { // the templates to begin a note with
  $('start').replaceChildren(el('span', 'Template:'), ...all().map(t => el('button', t.name, { onclick: () => {
    const x = template(t.name); if (note.value !== x) snap(); set(x, begin(x)); status(`${t.name} started.`, `Say “next section” or “go to ${t.headings[t.headings.length >> 1].toLowerCase()}” to move.`);
  } })), el('button', 'Edit', { onclick: () => { $('templates').open = true; $('templates').scrollIntoView({ behavior: 'smooth' }); } }));
}
function form(i, msg = '') {
  const L = all(), t = L[i], tab = (name, k) => { const b = el('button', name, { type: 'button', onclick: () => { if (k !== chosen && (!edited() || store())) { form(k); if (!all()[k]) $('t-name').focus(); } } }); b.setAttribute('aria-pressed', k === i); return b; };
  chosen = i; $('t-list').replaceChildren(...L.map((x, k) => tab(x.name, k)), tab('New template', L.length)); $('t-name').value = t?.name || ''; $('t-heads').value = (t?.headings || []).join('\n'); $('t-heads').rows = Math.max(5, (t?.headings.length || 0) + 1);
  $('t-drop').hidden = !t; $('t-undo').hidden = !gone; $('t-msg').textContent = msg; $('t-first').hidden = !FIRST.some(f => !L.some(x => x.name === f.name));
}
const edited = () => { const t = all()[chosen]; return t ? $('t-name').value.trim() !== t.name || tidy($('t-heads').value).join('\n') !== t.headings.join('\n') : !!($('t-name').value.trim() || $('t-heads').value.trim()); };
function change(list) { const old = unique([...keep.get('heads', []), ...headings()]); keep.set('heads', old); keep.set('templates', list); use(list, old); teach(); begins(); buttons(); }
function store() {
  const L = all(), name = $('t-name').value.replace(/\s+/g, ' ').trim().slice(0, 40), heads = tidy($('t-heads').value), say = t => { $('t-msg').textContent = t; return false; };
  if (!name) return say('Please write a name for this template.'); if (!heads.length) return say('Please write at least one heading.');
  if (L.some((t, k) => k !== chosen && t.name.toLowerCase() === name.toLowerCase())) return say(`You already have a template called “${name}”. Please choose another name.`);
  const next = [...L], blank = L[chosen] && note.value.trim() && note.value.trim() === template(L[chosen].name).trim(); next[chosen] = { name, headings: heads }; gone = null; change(next);
  if (blank && note.value !== template(name)) { const x = template(name); set(x, begin(x)); } // an empty note made from it changes with it
  form(chosen, `Saved. “${name}” has ${heads.length} heading${heads.length > 1 ? 's' : ''}. Say “go to ${heads[heads.length - 1].toLowerCase()}” to move there.`); return true;
}
$('t-form').onsubmit = e => { e.preventDefault(); store(); };
$('t-add').onclick = () => { const h = $('t-heads'); h.value = h.value.trimEnd() + (h.value.trim() ? '\n' : ''); h.rows = Math.max(h.rows, h.value.split('\n').length + 1); h.focus(); h.setSelectionRange(h.value.length, h.value.length); };
$('t-drop').onclick = () => { const L = all(); gone = [chosen, L[chosen]]; change(L.filter((_, k) => k !== chosen)); form(Math.max(0, Math.min(chosen, L.length - 2)), `“${gone[1].name}” deleted.`); };
$('t-undo').onclick = () => { const L = [...all()], [k, t] = gone; L.splice(k, 0, t); gone = null; change(L); form(k, `“${t.name}” is back.`); };
$('t-first').onclick = () => { change([...all(), ...FIRST.filter(f => !all().some(t => t.name.toLowerCase() === f.name.toLowerCase()))]); form(all().length - 1, 'The original templates are back.'); };
use(keep.get('templates', FIRST), keep.get('heads', []));

// ---- the speech engine
const bySound = L => { for (const [a, b] of L || []) if (a !== b) (facts.guess ||= []).push(`${a} → ${b}`); };
let worker = null, ready = false, asks = {};
const on = {
  ideas: m => { // words that sound like the doubtful one
    if (!$('fixer').open || $('wrong').value !== m.word || !m.list.length) return; const p = el('p', 'Did you mean: ');
    p.append(...m.list.map(w => el('button', w, { type: 'button', onclick: () => { $('right').value = w; for (const b of p.children) b.setAttribute('aria-pressed', b.textContent === w); } }))); $('maybe').replaceChildren(p); $('maybe').hidden = false;
  },
  progress: m => { if (!m.cached) { $('bar').hidden = false; $('bar').value = m.done / m.total; status(`Downloading: ${Math.round(m.done / 1e6)} of ${Math.round(m.total / 1e6)} MB`, 'One time only. Keep this page open.'); } },
  starting: () => { $('bar').hidden = true; }, level: m => {
    if (!live) return; $('level').firstChild.style.transform = `scaleX(${Math.min(1, Math.sqrt(m.level) * 2.4)})`;
    live.noisy = m.noisy ? (live.noisy || 0) + 1 : 0; if (live.noisy === 24 && !live.stopped) status('Listening…', 'It is noisy here. Hold the phone close to your mouth.');
  },
  text: m => {
    if (m.id) { asks[m.id]?.(m); delete asks[m.id]; return; }
    facts.audio = (facts.audio || 0) + m.audioS; facts.ms = (facts.ms || 0) + m.ms; if (!m.later) facts.waits.push(m.waitMs); if (!live || m.run !== live.run) return;
    bySound(m.guess); if (live.hint && !live.stopped) { live.hint = false; where(); }
    if (m.text || m.later) { live.voice = Math.max(live.voice ?? -99, m.voice); live.noise = Math.min(live.noise ?? 0, m.noise); } live.raw.push(m.later ? '…' : m.text);
    if (live.line === null && live.mode === 'pause') add(m); else { live.seq.push(m); if (live.line !== null) live.out.textContent = spoken(live.seq.map(s => s.text)); }
  },
  again: m => {
    if (!live || m.run !== live.run) return; bySound(m.guess); const f = (facts.again ||= { n: 0, ms: 0 }); f.n++; f.ms += m.ms;
    better(m); if (live.line !== null) live.out.textContent = spoken(live.seq.map(s => s.text));
  },
  aside: m => { // a quiet voice was not typed
    facts.aside = (facts.aside || 0) + 1; if (!live || m.run !== live.run) return; live.aside = m.count;
    if (live.line === null && !live.stopped) { live.hint = true; status('Listening…', 'A quiet voice was left out. If it was you, hold the phone closer.'); }
  },
  stopped: m => {
    const s = live; if (!s || m.run !== s.run) return; if (s.line === null && s.mode === 'stop') s.seq.forEach(put); if (s.tapped) (facts.ends ||= []).push(((performance.now() - s.tapped) / 1000).toFixed(1));
    if (s.line !== null) { const a = s.seq.map(x => x.text).join(' | '), b = s.raw.join(' | '); facts.result[s.line] = JSON.stringify(a) + (a === b ? '' : `\n   first: ${JSON.stringify(b)}`); } if (s.voice !== undefined) (facts.loud ||= []).push(`${s.voice}/${s.noise}`);
    live = null; idle(); report(); const heard = s.raw.some(Boolean), n = s.line === null && s.aside; if (n) { $('aside').firstChild.textContent = n > 1 ? `${n} quiet voices were left out.` : 'A quiet voice was left out.'; $('aside').lastChild.textContent = n > 1 ? 'Type them' : 'Type it'; $('aside').hidden = false; }
    status(heard ? 'Done. Please read it.' : 'I did not hear any words.', !heard || s.voice < -46 || s.voice - s.noise < 15 ? HOLD : ''); renew();
  },
  guide: m => { facts.guide = m.state; report(); },
  error: m => { fail(m.where, m.message); },
};
// The first model is the best one. A phone that already has an earlier one keeps using it until the better one is downloaded.
const MODELS = ['model.json', 'model-3.json', 'model-2.json', 'model-1.json']; let model = MODELS[0];
const files = async m => { const i = await (await fetch('model/' + m)).json(); return [i.graph, ...i.parts].map(p => new URL('model/' + p.name, location.href).href); };
const saved = () => caches.open('speech-model-v1'), stored = async (m = model) => { try { const c = await saved(); for (const f of await files(m)) if (!(await c.match(f))) return false; return true; } catch { return false; } };
function boot(threads) {
  return new Promise((ok, no) => {
    worker?.terminate(); worker = new Worker(new URL('./engine.js', import.meta.url), { type: 'module' }); worker.onerror = e => no(new Error(e.message || 'the speech engine could not start'));
    worker.onmessage = ({ data: m }) => { if (m.type === 'ready') { facts.ready = m; ok(m); } else if (m.type === 'error' && m.where === 'init') no(new Error(m.message)); else on[m.type]?.(m); };
    worker.postMessage({ type: 'init', threads, model, ...hears() });
  });
}
async function clip() { // the sample recording
  const v = new DataView(await (await fetch('samples/sample.wav')).arrayBuffer()); let o = 12; while (v.getUint32(o, false) !== 0x64617461) o += 8 + v.getUint32(o + 4, true);
  return { data: Float32Array.from({ length: v.getUint32(o + 4, true) / 2 }, (_, i) => v.getInt16(o + 8 + i * 2, true) / 32768), rate: v.getUint32(24, true) };
}
$('aside').lastChild.onclick = async () => { // it was the doctor after all
  if (live || !ready) return; $('aside').hidden = true; status('Typing…'); const m = await ask({ type: 'aside' }); bySound(m.guess); if (m.text) put(m); status(m.text ? 'Done. Please read it.' : 'I did not hear any words.');
};
const ask = c => new Promise(ok => { const id = 'c' + Math.random(); asks[id] = ok; worker.postMessage({ type: 'clip', id, ...c }); });
// More processor threads are not always faster on a phone, because some of its cores are slow. Try both once and remember.
async function tune() {
  const c = await clip(), tries = [];
  for (const n of [Math.min(4, cores), 2]) { if (tries.length && !(await stored())) break; await boot(n); status('Finding the fastest setting for this phone…', 'One time only, less than a minute.'); const a = await ask(c), b = await ask(c), m = a.ms < b.ms ? a : b; tries.push({ n, x: (m.audioS * 1000) / m.ms }); }
  const best = tries.reduce((a, b) => (b.x > a.x ? b : a)).n; if (best !== 2) await boot(best); keep.set('threads', best); keep.set('tries', tries.map(t => `${t.n} threads ${t.x.toFixed(1)}x`).join(', '));
}
async function start(early) { // early: the model is on the phone, so speaking can begin before it is ready
  $('get').hidden = true; $('mic').hidden = false; $('mic').disabled = true; status('Getting ready…');
  try {
    const n = !isolated ? 1 : cores < 3 ? 2 : keep.get('threads', 0);
    if (n) { const p = boot(n); if (early) { ready = true; $('mic').disabled = false; status(''); } await p; } else await tune();
    $('bar').hidden = true; if (!ready) { ready = true; $('mic').disabled = false; status('Ready.'); } report();
    if (model === MODELS[0]) saved().then(async c => { const now = await files(MODELS[0]); for (const m of MODELS.slice(1)) for (const f of await files(m)) if (!now.includes(f)) await c.delete(f); }).catch(() => {}); return true; // earlier models are not needed any more
  } catch (e) { ready = false; worker?.terminate(); worker = null; if (live) { live.mic?.close(); live = null; idle(); } $('bar').hidden = true; $('mic').hidden = true; $('get').hidden = false; $('get').textContent = 'Try again'; fail('starting', e); }
  report();
}
$('better').lastElementChild.onclick = async ({ target: b }) => {
  const t = $('better').firstElementChild, w = new Worker(new URL('./engine.js', import.meta.url), { type: 'module' }); b.disabled = true; t.textContent = 'Downloading…';
  const ok = await new Promise(ok => { w.onerror = () => ok(false); w.onmessage = ({ data: m }) => { if (m.type === 'progress') t.textContent = `Downloading… ${Math.floor((m.done / m.total) * 100)}%. You can go on working.`; else if (m.type === 'saved') ok(true); else if (m.type === 'error') { (facts.errors ||= []).push(`${m.where}: ${m.message}`); ok(false); } }; w.postMessage({ type: 'save', model: MODELS[0] }); });
  w.terminate(); while (live) await wait(500); b.disabled = false; $('better').hidden = ok; t.textContent = 'The download stopped. The earlier model still works.'; b.textContent = 'Try again';
  if (ok) { const before = model; ready = false; model = MODELS[0]; if (!(await start())) { model = before; await start(true); $('better').hidden = false; } } report();
};
$('get').onclick = () => { navigator.storage?.persist?.().then(p => { facts.persist = p; report(); }).catch(() => {}); start(); };

// ---- speaking
let live = null, run = 0;
function busy(b) { document.body.classList.toggle('live', b && live?.line === null); for (const x of document.querySelectorAll('#lines button,#mic,#sample,#list,#new,#start button,#fix,[name=mode]')) if (x !== live?.btn) x.disabled = b; }
function idle() { note.readOnly = false; $('mic').textContent = 'Speak'; for (const b of document.querySelectorAll('#lines button')) b.textContent = 'Read'; for (const b of document.querySelectorAll('.on')) b.classList.remove('on'); $('level').firstChild.style.transform = ''; busy(false); $('mic').disabled = !ready; }
async function speak(btn, line = null, out) {
  if (live || !worker) return; const s = (live = { run: ++run, raw: [], seq: [], line, out, btn, mode: document.querySelector('[name=mode]:checked').value }); if (out) out.textContent = ''; $('aside').hidden = true; note.blur();
  btn.textContent = line === null ? 'Starting…' : 'Wait…'; btn.classList.add('on'); busy(true); status('Opening the microphone…');
  try {
    s.mic = await listen({ start: rate => worker?.postMessage({ type: 'start', run: s.run, rate }), sound: x => worker?.postMessage({ type: 'audio', data: x }, [x.buffer]), ended: () => { (facts.errors ||= []).push('the phone took the microphone away'); if (live === s) stop(true); } });
    if (live !== s) return s.mic.close(); if (s.stopped) return end(s);
    btn.textContent = 'Stop'; navigator.vibrate?.(40); if (line === null) where(); else status('Listening…'); s.lock = await navigator.wakeLock?.request('screen').catch(() => null); if (s.ended) s.lock?.release();
  } catch (e) {
    if (live === s) { live = null; idle(); } const no = e.name === 'NotAllowedError'; fail('microphone', no ? 'permission was refused' : `${e.name || ''} ${e.message}`); if (no) status('The microphone is blocked.', 'Allow it for this page in your browser’s settings, then tap Speak again.');
  }
}
async function stop(now) { const s = live; if (!s || s.stopped) return; s.stopped = true; note.readOnly = true; s.tapped = performance.now(); s.btn.disabled = true; status('Typing…'); if (!s.mic) return; if (!now) await wait(300); end(s); } // the last word is often still being said
function end(s) { if (s.ended) return; s.ended = true; const m = s.mic; m.close(); s.lock?.release(); facts.mic = `${m.way}, ${m.kind} microphone, ${m.rate} Hz, filters: ${m.filters}`; (facts.share ||= []).push(Math.round(m.share() * 100)); worker?.postMessage({ type: 'stop', whole: s.line !== null || s.mode === 'stop' || (!s.edited && (!s.seq.length || s.mark === here())) }); }
const toggle = (b, i, o) => (live?.btn === b ? stop() : speak(b, i, o));
$('mic').onclick = () => toggle($('mic'));
for (const r of document.querySelectorAll('[name=mode]')) { r.checked = r.value === keep.get('mode', 'pause'); r.onchange = () => keep.set('mode', r.value); }

// ---- phone check
LINES.forEach((t, i) => { const li = el('li'), b = el('button', 'Read', { id: 'read-' + i }), o = el('output'); b.setAttribute('aria-label', 'Read line ' + (i + 1)); b.onclick = () => ready && toggle(b, i, o); const say = el('p', Array.isArray(t) ? t[1] : t); if (Array.isArray(t)) say.prepend(el('small', t[0])); li.append(say, b, o); $('lines').append(li); });
function report() {
  const f = facts, r = f.ready, w = [...f.waits].sort((a, b) => a - b), L = ['Pulse Read 16', 'Phone: ' + navigator.userAgent, `Home Screen app: ${matchMedia('(display-mode: standalone)').matches || !!navigator.standalone} | cores: ${cores} | fast mode: ${isolated} | saved storage: ${f.persist ?? '-'}`];
  if (r) L.push(`Model: ${model === MODELS[0] ? 'new' : 'earlier, ' + model}, ${r.fetched ? 'downloaded' : 'from phone'} in ${(r.loadMs / 1000).toFixed(1)} s, started in ${(r.startMs / 1000).toFixed(1)} s, threads ${r.threads}, memory ${r.heapMB} MB, language guide ${f.guide || 'off'}`);
  if (keep.get('tries')) L.push('Speed test: ' + keep.get('tries')); if (f.mic) L.push('Microphone: ' + f.mic); if (f.share) L.push(`Sound received: ${f.share.join('%, ')}%`); if (f.loud) L.push('Voice/background (dB): ' + f.loud.join(', ')); if (f.guess) L.push('Decided by sound: ' + f.guess.slice(-30).join(', '));
  if (f.audio) L.push(`Speed: ${f.audio.toFixed(1)} s of speech in ${(f.ms / 1000).toFixed(1)} s (${((f.audio * 1000) / f.ms).toFixed(1)} times real time), wait after a pause ${(w[w.length >> 1] / 1000).toFixed(1)} s, longest ${(w[w.length - 1] / 1000).toFixed(1)} s`);
  if (f.aside) L.push(`Quiet voices left out: ${f.aside}`); if (f.again) L.push(`Read again: ${f.again.n} sentences, ${(f.again.ms / f.again.n / 1000).toFixed(1)} s each`); if (f.ends) L.push(`Wait after Stop: ${f.ends.join(', ')} s`);
  f.result.forEach((x, i) => x && L.push(`Line ${i + 1}: ${x}`)); (f.errors || []).forEach(e => L.push('Error: ' + e)); $('facts').textContent = L.join('\n');
}
$('send').onclick = async () => { if (!(await copy($('facts').textContent, $('send')))) getSelection().selectAllChildren($('facts')); };
$('sample').onclick = async () => { if (!ready || live) return; $('sample').disabled = true; status('Converting a sample recording…'); const m = await ask(await clip()); $('sample').disabled = false; $('sampled').textContent = spoken([m.text]); status(`It works. ${m.audioS.toFixed(1)} s of speech took ${(m.ms / 1000).toFixed(1)} s.`); };

// ---- offline use, updates and start
let fresh = false;
function renew() { if (fresh && !live && !document.querySelector('dialog[open]') && (document.hidden || document.activeElement !== note)) { fresh = false; save().then(() => location.reload()); } }
const had = !!navigator.serviceWorker?.controller;
navigator.serviceWorker?.register('sw.js').catch(e => (facts.errors ||= []).push('offline use: ' + e.message));
navigator.serviceWorker?.addEventListener('controllerchange', () => { let once = '1'; try { once = sessionStorage.getItem('fresh'); sessionStorage.setItem('fresh', '1'); } catch {} if (had) { fresh = true; renew(); } else if (!isolated && !worker && !once) location.reload(); });
// The old link: offers the move, and leads to the new link once everything is there. "?old" still shows what was left behind.
if (atOld) { const been = keep.get('moved'); if (been && location.search !== '?old') location.replace(NEW + '/'); $('moved').hidden = false; $('moved').firstChild.replaceChildren(been ? 'Your notes are now at ' : 'Pulse Read has a new link: ', el('b', NAME), been ? '. These are the old copies.' : ''); $('moved').lastChild.textContent = been ? 'Open the new link' : 'Move my notes'; $('moved').lastChild.onclick = async () => { await stop(true); await save(); location.href = been ? NEW + '/' : 'move.html'; }; }
(async () => {
  begins(); form(0); const id = keep.get('open', ''); show(blank()); keep.set('open', id); pinForm(); report();
  if (await db.isLocked().catch(() => false)) gate().then(reopen); else await reopen();
  if (window.tooOld) return; // js/old.js has said what to do
  for (const m of MODELS) if (await stored(m)) {
    model = m; $('better').hidden = m === MODELS[0]; if (!isolated && navigator.serviceWorker && !had) { status('Getting ready…'); await wait(9000); } // first time at a new link, with the model already here: the page reloads itself once to switch on fast mode
    return start(true);
  }
  $('mic').hidden = true; $('get').hidden = false; status('The speech model must be downloaded once.', 'Use Wi-Fi. After that it works without internet.');
  if (!isolated && navigator.serviceWorker && !had) { $('get').disabled = true; await wait(9000); $('get').disabled = false; } // the page reloads itself once here to switch on fast mode
})();
