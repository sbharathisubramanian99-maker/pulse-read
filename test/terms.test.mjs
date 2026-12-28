import fs from 'node:fs';
import { around, compile, choose, SHORTS } from '../js/terms.js';
import { load, level, doubts } from '../js/check.js';
load(fs.readFileSync(new URL('../model/words.txt', import.meta.url), 'utf8'));
let bad = 0; const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('FAILED', name, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };
const same = t => is('must stay: ' + t, around(t), { text: t, guess: [] }), to = (a, b) => is(a, around(a).text, b);
// Everyday words that only the words around them can tell apart from a short form
to('He had lots since one year.', 'He had LUTS since one year.'); to('presented with las.', 'presented with LUTS.'); to('history of laps for two months', 'history of LUTS for two months'); to('no lats', 'no LUTS');
to('Plan for delab.', 'Plan for D lap.'); to('The lap was done before the surgery.', 'D lap was done before the surgery.'); to('the lab and biopsy done', 'D lap and biopsy done'); to('status post the lap', 'status post D lap');
to('The lab showed small nodules.', 'D lap showed small nodules.'); to('planned for CRS with hyperaxi.', 'planned for CRS with HIPEC.'); same('CRS with hyperthermic chemotherapy'); same('CRS and biopsy'); to('biopsy then {full stop}', 'biopsy done {full stop}'); same('duct clipped, then'); same('Then {comma} the duct'); to('and BM for six hours', 'NBM for six hours');
for (const t of ['lots of small bowel loops', 'presented with lots of pain', 'with lots of adhesions', 'He has a lot of pain', 'the lap pads were removed', 'planned for the lap chole', 'The lab report was normal.', 'The lab showed haemoglobin 12', 'sent to the lab', 'the lab value was high', 'passed flatus and BM', 'BM and flatus passed', 'the lap was opened', 'counts correct with laps and needles', 'all cuts were closed']) same(t);
// How strongly words are protected
is('levels', ['ceftriaxone', 'Lyrica', 'CRS', 'the', 'lab', 'lats', 'delab'].map(level), [3, 3, 2, 2, 2, 1, 0]);
for (const w of ['LUTS', 'CRS', 'HIPEC', 'MRM', 'SLNB', 'NACT', 'CTRT', 'PCNL', 'RIRS', 'TDS', 'POD']) is('known short form ' + w, SHORTS.has(w), true);
is('short forms are not pointed out', doubts('D lap done, planned for CRS and HIPEC. Known case of LUTS. Lap chole done POD 1.').length, 0);
is('unknown short form is pointed out', doubts('SSD applied').map(d => d.word), ['SSD']);
is('a guess is pointed out until confirmed', [doubts('CRS done', [], [], ['CRS']).map(d => [d.word, d.at, d.guess]), doubts('CRS done', [], ['CRS'], ['CRS']), doubts('ACRS done', ['ACRS'], [], ['CRS'])], [[['CRS', 0, true]], [], []]);
// Choosing between what was heard and a term
const words = t => t.split(' ').map(s => ({ s })), hit = (write, from, end, cost) => ({ cost, from, to: end, term: { write, key: write.toLowerCase().replace(/[^a-z0-9]/g, ''), size: write.replace(/[^a-z0-9]/gi, '').length } }), pick = (t, ...hits) => choose({ words: words(t), hits }, { level });
is('joins a split short form', pick('CT RT completed', hit('CTRT', 0, 1, 5)), 'CTRT completed'); is('keeps a full stop', pick('We did CT RT.', hit('CTRT', 2, 3, 5)), 'We did CTRT.'); is('drops the dots', pick('C.R.S. was done', hit('CRS', 0, 0, 3)), 'CRS was done');
is('close sound', pick('TRS was done', hit('CRS', 0, 0, 1.2)), 'CRS was done'); is('two close short forms: keeps what was heard', pick('SMB was free', hit('SMV', 0, 0, 1.7), hit('SMA', 0, 0, 2.5)), 'SMB was free');
is('never replaces a drug', pick('Lyrica given now', hit('LAR', 0, 0, 0)), 'Lyrica given now'); is('never replaces a side', pick('left MRM done', hit('LFT', 0, 0, 0)), 'left MRM done'); is('never replaces a number', pick('10 mm port', hit('TEP', 0, 0, 0)), '10 mm port');
is('protects common words', pick('the lab was clean', hit('D lap', 0, 1, 2.6)), 'the lab was clean');
console.log(bad ? bad + ' FAILED' : 'all term tests pass'); process.exit(bad ? 1 : 0);
