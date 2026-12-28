import { sound, distance, prepare, closest } from '../js/suggest.js';
import { load } from '../js/check.js';
import { TERMS, SHORT } from '../js/terms.js';
import { readFileSync } from 'fs';
let bad = 0; const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('FAILED', name, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };
const { first, rest } = load(readFileSync(new URL('../model/words.txt', import.meta.url), 'utf8')), L = [...prepare([...TERMS, ...SHORT, ...first], 0.08), ...prepare(rest)];
is('alike in sound', [sound('ceftriaxone'), sound('Xylocaine'), sound('phenytoin')], ['seftriakson', 'silokain', 'fenitoin']); is('same word', distance('abc', 'abc'), 0);
// What the speech model really wrote on a phone or in recordings, and what was said
for (const [wrote, said] of [['sufriazon', 'ceftriaxone'], ['pantacid', 'pantocid'], ['posaconasoly', 'posaconazole'], ['umblicalops', 'umbilical port'], ['Epilon', 'Ethilon'], ['parsetamol', 'paracetamol'], ['metronidasol', 'metronidazole'], ['colecystectomi', 'cholecystectomy'], ['HAPEC', 'HIPEC'], ['levocarnitin', 'levocarnitine'], ['hepatico jejunostomi', 'hepaticojejunostomy'], ['urethroplesty', 'urethroplasty'], ['peritonectomi', 'peritonectomy'], ['piptas', 'piptaz'], ['trinexa', 'trenaxa'], ['nefroureterectomi', 'nephroureterectomy']]) { const s = closest(wrote, L, 5); if (!s.some(w => w.toLowerCase() === said.toLowerCase())) { bad++; console.log('FAILED', wrote, '->', said, '| got', s.join(', ')); } }
is('own words come first', closest('liga shor', [...prepare(['LigaSure'], 0.16), ...L], 1), ['LigaSure']); is('nothing for a very short word', closest('ab', L), []); is('nothing for something else', closest('qqqqqqqqqqqqqqqqqqqqqq', L), []);
console.log(bad ? bad + ' FAILED' : 'all suggestion tests pass'); process.exit(bad ? 1 : 0);
