// Turns what the speech model wrote into op note text: spoken punctuation, layout and voice commands.
// The model marks commands with braces, e.g. "{comma}" or "{colon}", which is how the punctuation
// mark is told apart from the organ. Words without braces only count when they cannot be anything else.
import { british } from './british.js';
import { isKnown, isDrug } from './check.js';
const C = {
  comma: ',', 'full stop': '.', fullstop: '.', 'question mark': '?', 'exclamation mark': '!', semicolon: ';', 'semi colon': ';',
  'colon sign': ':', 'colon mark': ':', 'colon symbol': ':', 'open bracket': '(', 'open brackets': '(', 'close bracket': ')', 'close brackets': ')', 'closed bracket': ')',
  hyphen: '-', dash: '–', slash: '/', 'forward slash': '/', 'percent sign': '%', 'plus sign': '+', 'equal sign': '=',
  'new line': 'line', newline: 'line', 'next line': 'line', 'new paragraph': 'para', 'next paragraph': 'para', 'next point': 'point', 'new point': 'point',
  'next section': 'next', 'next heading': 'next', 'previous section': 'prev', 'previous heading': 'prev', 'undo that': 'undo', 'delete that': 'undo', 'stop dictation': 'stop', 'start dictation': 'stop',
};
const BRACED = { ...C, period: '.', colon: ':', coma: ',', paragraph: 'para', 'open paren': '(', 'close paren': ')', 'open parenthesis': '(', 'close parenthesis': ')', undo: 'undo', 'next dictation': 'next', 'next session': 'next', 'next selection': 'next' };
const byLength = o => Object.keys(o).sort((a, b) => b.length - a.length).join('|').replace(/ /g, '[ -]?');
const TAIL = new RegExp(`(${byLength(BRACED)})\\s*\\}+`, 'gi'), BARE = new RegExp(`\\b(${byLength(C)})\\b`, 'gi');
const norm = s => s.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/ +/g, ' ').trim();

function near(a, b) { // true when a and b differ by at most one letter
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
function command(inner) {
  const s = norm(inner); if (!s) return null;
  if (BRACED[s]) return BRACED[s];
  for (const k of Object.keys(BRACED)) if (k.length > 4 && (s.endsWith(k) || s.replace(/ /g, '') === k.replace(/ /g, '') || near(s, k))) return BRACED[k];
  return null;
}

export function parse(raw, headings = []) {
  const found = [], hold = c => `\u0001${found.push(c) - 1}\u0002`;
  let s = raw.replace(/\{\s*(next|previous)\b[^{}]*section\s*\}/gi, '{$1 section}').replace(/\b(?:W will|will ?st|will) ?stop(?=[\s.]*$)|\bwillstop\b/gi, m => (/^will stop$/i.test(m) ? m : '{full stop}')).replace(/\bgo to (the )?advise\b/gi, 'go to advice').replace(/\btoday(?:['’]?s)? date\b/gi, () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })).replace(/\bG(?:o|0)? to (?=\w)/g, 'go to ').replace(/[\s.]*\[?(?:E?cho|ch)\]?\s*$/, m => (/[[\]]|^E/.test(m.trim()) ? ' ' : m)) // the model's label for silence
    .replace(/^\s*(?![A-Z]{4})[A-Za-z]{0,5}\][\s.,]*/, '').replace(/\}([a-z]{1,2})(?=\s|$)/g, '}').replace(/(^|\s)\w\]\s*/g, '$1')
    .replace(/\[?\b([A-Z][A-Z /-]{3,})\]/g, (_, h) => h[0] + h.slice(1).toLowerCase())
    .replace(/\{\s*([^{}\s]+)\s*\}\s*([^{}\s]+)\s*\}/g, '{$1 $2}')
    .replace(/\{([^{}]*)\}/g, (_, t) => { const c = command(t); return c ? hold(c) : t; })
    .replace(TAIL, (_, t) => ` ${hold(BRACED[norm(t)] || command(t))}`)
    .replace(/(\u0001\d+\u0002)\s*\{?\s*sign\b\s*\}?/gi, '$1').replace(/[{}[\]]/g, ' ');
  s = s.replace(BARE, m => { const c = C[norm(m)] || command(m); return c ? hold(c) : m; });
  if (headings.length) {
    const plain = h => h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), names = headings.map(plain).filter(Boolean).sort((a, b) => b.length - a.length).map(h => h.replace(/ /g, '[ /-]?') + (/.{4}[a-z]$/.test(h) ? '?' : ''));
    if (names.length) s = s.replace(new RegExp(`\\bgo to (?:the )?(${names.join('|')})\\b(?: section| heading)?`, 'gi'), (_, h) => {
      const k = plain(h).replace(/ /g, ''), hit = headings.find(x => plain(x).replace(/ /g, '') === k) || headings.find(x => { const n = plain(x).replace(/ /g, ''); return n.length > 4 && n.slice(0, -1) === k; });
      return hit ? hold('go:' + hit) : _;
    });
  }
  const out = [];
  s.split(/(\u0001\d+\u0002)/).forEach(p => {
    const m = /^\u0001(\d+)\u0002$/.exec(p);
    if (m) out.push({ c: found[+m[1]] }); else if ((p = p.replace(/\s+/g, ' ').trim())) out.push({ t: p });
  });
  // The model adds its own marks next to a spoken one, and a full stop at every pause. Keep only what was said.
  out.forEach((x, i) => {
    if (!x.t) return;
    if (i) x.t = x.t.replace(/^[\s.,;:]+/, '');
    if (i === out.length - 1) x.t = x.t.replace(/[\s.]+$/, ''); else if (out[i + 1].c) x.t = x.t.replace(/[\s.,;:]+$/, '');
  });
  return out.filter(x => x.c || x.t);
}

const KEEP = new Set('Foley Kocher Calot Babcock Allis Bakri Pfannenstiel Lanz McBurney Trendelenburg Lloyd Veress Hasson Ryle Penrose Jackson Vicryl Prolene Ethilon Monocryl Mersilk Betadine Surgicel Cobb Richter Hartmann Whipple Meckel Morrison Douglas Doppler Hb I'.split(' '));
// Adds one spoken piece to the text already there, with the right spacing and capitals.
export function append(text, item) {
  if (item.t) {
    let t = item.t; const fresh = !text.trim() || /[.?!]\s*$|\n\s*(\d+\. )?$/.test(text), first = /^[A-Za-z']+/.exec(t)?.[0] || '';
    if (fresh) t = t[0].toUpperCase() + t.slice(1);
    else if (/^[A-Z][a-z']+$/.test(first) && !KEEP.has(first.replace(/'s$/, ''))) t = t[0].toLowerCase() + t.slice(1);
    return text + (!text || /[\s(/-]$/.test(text) ? '' : ' ') + t;
  }
  const c = item.c, bare = text.replace(/[ \t]+$/, '');
  if (c === 'line') return bare + '\n';
  if (c === 'para') return bare + '\n\n';
  if (c === 'point') { const last = [...bare.matchAll(/^(\d+)\. /gm)].pop(), n = last ? +last[1] + 1 : 1; return (bare ? bare.replace(/\n+$/, '') + '\n' : '') + n + '. '; }
  if (c === '(') return bare + (bare && !/[\n(]$/.test(bare) ? ' (' : '(');
  if (c === '–' || c === '+' || c === '=') return bare + ' ' + c;
  if (/^[,.?!;:)%/-]$/.test(c)) return (/[,.;:]$/.test(bare) && /[,.;:?!]/.test(c) ? bare.slice(0, -1) : bare) + c;
  return text;
}

const UK = { vickryl: 'Vicryl' };
const SUTURE = 'vicryl|prolene|ethilon|monocryl|mersilk|silk|pds|nylon|catgut|chromic';
// Stage and spread of a cancer, written in one way: T3N1M0, ypT2N0, stage IIB, level 1B, CC0.
const DIGIT = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, i: 1, ii: 2, iii: 3, iv: 4, v: 5 }, digit = w => DIGIT[w.toLowerCase()] ?? w;
const LEVEL = '(?:one|two|three|four|five|six|seven|IV|VI{0,2}|I{2,3}|I(?= ?[AB]\\b| (?:to|and|nodes?)\\b)|[1-7])';
// Cancer stages are written in Roman numerals (stage IIB), as the doctor asked. Other numbered stages keep their number: CKD stage 3, stage 1 of a repair, "at this stage 2 drains were placed".
const roman = n => ['0', 'I', 'II', 'III', 'IV'][digit(n)] ?? n;
const OTHER_STAGE = /\b(?:this|that|which|any|each|every|same|CKD|AKI|kidney disease|renal failure|hypertension|ulcer|sore|injury|ROP|retinopathy|lymph(?:o)?edema|AVN|necrosis|osteonecrosis|hypospadias|repair|labou?r|sarcoidosis|prolapse|HIV|Parkinson\S*|sleep)[,:]? $/i;
const OTHER_USE = /^ (?:of (?:the |an? )?(?:operation|procedure|surgery|repair|labou?r|reconstruction|anaesthesia|anesthesia)|hypertension|CKD|(?:chronic )?kidney|(?:pressure|bed|decubitus|diabetic) |ulcers?|sores?|(?:hypospadias |urethral )?(?:repair|operation|procedure|surgery|reconstruction|urethroplasty|orchi\w+|labou?r)|prolapse|haemorrhoids?|hemorrhoids?|lymph(?:o)?edema|drains?|ports?|sutures?|clips?|units?|cm|mm)\b/i;
export const stages = t => t
  .replace(/\b(?:W?([Yy]) ?)?(?:([CPcp]) ?)?T ?(is|[0-4X]) ?([A-Da-d])?[ ,]*N ?([0-3X]) ?([A-Ca-c])?(?=[ ,]*M ?[01X]|[^A-Za-z0-9]|$)(?:[ ,]*M ?([01X]) ?([A-Ca-c])?(?![A-Za-z0-9]))?/g, (all, y, c, T, a = '', N, b = '', M, d = '') => `${y ? 'y' : ''}${(c || (y ? 'p' : '')).toLowerCase()}T${T}${a.toLowerCase()}N${N}${b.toLowerCase()}${M === undefined ? '' : 'M' + M + d.toLowerCase()}`)
  .replace(/\b(stages?|FIGO|AJCC) (zero|one|two|three|four|IV|I{2,3}|I(?= ?[A-D]\b| (?:disease|cancer|carcinoma)\b|[.,]|$)|[0-4])(?:([A-D][1-3])| ?([A-D])(?![A-Za-z]))?(?![A-Za-z0-9])/gi, (all, w, n, sub, A, at, s) => {
    const after = s.slice(at + all.length), put = OTHER_STAGE.test(s.slice(0, at)) || OTHER_USE.test(after) ? digit : roman; if (sub) return `${w} ${put(n)}${sub.toUpperCase()}`;
    return `${w} ${put(n)}${!A ? '' : /[A-D]/.test(A) || /^(?:\s*$|[.,;]| (?:disease|cancer|carcinoma|tumou?r)\b)/i.test(after) ? A.toUpperCase() : ' ' + A}`;
  })
  .replace(/\b([Ss]tages? (?:I{1,3}|IV)[A-D]?[1-3]?(?:,| to| and| or| through|-) ?(?:stage )?)(one|two|three|four|[1-4])([A-D][1-3]?)?(?= (?:disease|cancers?|carcinomas?|tumou?rs?|patients?)\b|[.,;]|$)/g, (_, w, n, A = '') => w + roman(n) + A)
  .replace(new RegExp(`\\b[Ll]evels? ${LEVEL}(?: ?[AB])?(?![A-Za-z0-9])(?: (?:to|and|through) (?:levels? )?${LEVEL}(?: ?[AB])?(?![A-Za-z0-9]))?`, 'g'), m => m.replace(/\b(one|two|three|four|five|six|seven|IV|VI{0,2}|I{1,3})\b/g, digit).replace(/(\d) ([AB])\b/g, '$1$2'))
  .replace(/\b(one|two|three|four)([A-C])(?![A-Za-z])/g, (_, n, a) => digit(n) + a).replace(/(?<!\d ?)\bCC[ -]([0-3])(?![\d.%]| ?(?:ml|units?|of)\b)/g, 'CC$1');
const NUMBER = 'one two three four five six seven eight nine ten eleven twelve'.split(' ');
// Tidies a piece of text: joined words, ages, numbers before units, British spelling, sizes and sutures.
export function polish(t) {
  t = stages(t).replace(/\b(injection|tablet|syrup)(?=[a-z]{4})/gi, '$1 ').replace(/\b(\d{1,2})o(st|nd|rd|th)\b/g, '$1$2').replace(/\b((?:19|20)\d\d),? (?:st|nd|rd|th) (?=(?:January|February|March|April|May|June|July|August|September|October|November|December)\b)/g, '$1 ').replace(/\b(\d{1,3})[ -]?y(?:ea?|a)rs?[ -]old\b/gi, '$1 year old')
    .replace(new RegExp(`\\b(${NUMBER.join('|')})(?= (?:hours?|days?|weeks?|months?|years?|minutes?|cycles?|fractions?|units?|cm|mm|ml|litres?|liters?|mg|g|kg)\\b)`, 'gi'), w => NUMBER.indexOf(w.toLowerCase()) + 1);
  return t.replace(/[A-Za-z]+/g, w => { const u = UK[w.toLowerCase()]; return !u ? (isDrug(w) ? w : british(w, isKnown)) : w[0] === w[0].toUpperCase() ? u[0].toUpperCase() + u.slice(1) : u; })
    .replace(/(\d)\s*x\s*(?=\d)/g, '$1 × ').replace(new RegExp(`\\b([1-9])[ -]?0 (?=(?:${SUTURE})\\b)`, 'gi'), '$1-0 ');
}
export const say = (raw, text = '', headings) => parse(raw, headings).reduce((a, x) => append(a, x.t ? { t: polish(x.t) } : x), text);
