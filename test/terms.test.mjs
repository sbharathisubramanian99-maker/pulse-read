import fs from 'node:fs';
import { around, compile, choose, read, SHORTS } from '../js/terms.js';
import { load, level, doubts } from '../js/check.js';
load(fs.readFileSync(new URL('../model/words.txt', import.meta.url), 'utf8'));
let bad = 0; const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('FAILED', name, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };
const same = t => is('must stay: ' + t, around(t), { text: t, guess: [] }), to = (a, b) => is(a, around(a).text, b);
// Everyday words that only the words around them can tell apart from a short form
to('He had lots since one year.', 'He had LUTS since one year.'); to('presented with las.', 'presented with LUTS.'); to('history of laps for two months', 'history of LUTS for two months'); to('no lats', 'no LUTS');
to('Plan for delab.', 'Plan for D lap.'); to('The lap was done before the surgery.', 'D lap was done before the surgery.'); to('the lab and biopsy done', 'D lap and biopsy done'); to('status post the lap', 'status post D lap');
to('The lab showed small nodules.', 'D lap showed small nodules.'); to('planned for CRS with hyperaxi.', 'planned for CRS with HIPEC.'); same('CRS with hyperthermic chemotherapy'); same('CRS and biopsy'); to('biopsy then {full stop}', 'biopsy done {full stop}'); same('duct clipped, then'); same('Then {comma} the duct'); to('and BM for six hours', 'NBM for six hours');
for (const t of ['lots of small bowel loops', 'presented with lots of pain', 'with lots of adhesions', 'He has a lot of pain', 'the lap pads were removed', 'planned for the lap chole', 'The lab report was normal.', 'The lab showed haemoglobin 12', 'sent to the lab', 'the lab value was high', 'passed flatus and BM', 'BM and flatus passed', 'the lap was opened', 'counts correct with laps and needles', 'all cuts were closed']) same(t);
to('planned for CRS. and HAPEC {full stop}', 'planned for CRS. and HIPEC {full stop}'); to('planned for ZRS and HIPEC', 'planned for CRS and HIPEC'); to('planned for CRSN HIPEC', 'planned for CRS and HIPEC'); to('CRSN hapec done', 'CRS and HIPEC done'); same('CRSN was sent'); to('Hepak was done', 'HIPEC was done'); same('hypoxic'); same('Hipex 25 tablet'); same('tablet Hipex daily'); same('hepatic flexure'); same('hip x-ray'); same('the hype');
to('PCD shows no residual disease', 'PET CT shows no residual disease'); same('PCD placed in the abscess'); same('PCT was 2.5'); to('PET CT then outside', 'PET CT done outside'); same('Skin was cut, then outside the sheath');
// How strongly words are protected
is('levels', ['ceftriaxone', 'Lyrica', 'CRS', 'the', 'lab', 'lats', 'delab'].map(level), [3, 3, 2, 2, 2, 1, 0]);
is('operative words of every specialty are known', ['hepaticojejunostomy', 'peritonectomy', 'cytoreductive', 'urethroplasty', 'trachelectomy', 'sequestrectomy', 'ossiculoplasty', 'duraplasty', 'annuloplasty', 'fasciocutaneous', 'portoenterostomy', 'dacryocystorhinostomy', 'hemithyroidectomy', 'pancreaticoduodenectomy'].filter(w => level(w) < 2), []);
is('Indian brand names count as drugs', ['Piptaz', 'Trenaxa', 'Oframax', 'Zofer', 'Metolar', 'Urimax', 'Huminsulin', 'Daflon'].filter(w => level(w) !== 3), []);
for (const w of ['LUTS', 'CRS', 'HIPEC', 'MRM', 'SLNB', 'NACT', 'CTRT', 'PCNL', 'RIRS', 'TDS', 'POD']) is('known short form ' + w, SHORTS.has(w), true);
is('short forms are not pointed out', doubts('D lap done, planned for CRS and HIPEC. Known case of LUTS. Lap chole done POD 1.').length, 0);
is('impossible port size is pointed out', [doubts('A 110 mm umbilical port was inserted.').map(d => d.word), doubts('A 10 mm umbilical port and two 5 mm working ports were placed. A 40 mm stone near the port site.').map(d => d.word)], [['110 mm'], []]);
is('unknown short form is pointed out', doubts('SSD applied').map(d => d.word), ['SSD']);
is('a guess is pointed out until confirmed', [doubts('CRS done', [], [], ['CRS']).map(d => [d.word, d.at, d.guess]), doubts('CRS done', [], ['CRS'], ['CRS']), doubts('ACRS done', ['ACRS'], [], ['CRS'])], [[['CRS', 0, true]], [], []]);
// Choosing between what was heard and a term
const words = t => t.split(' ').map(s => ({ s })), hit = (write, from, end, cost) => ({ cost, from, to: end, term: { write, key: write.toLowerCase().replace(/[^a-z0-9]/g, ''), size: write.replace(/[^a-z0-9]/gi, '').length } }), pick = (t, ...hits) => choose({ words: words(t), hits }, { level });
is('joins a split short form', pick('CT RT completed', hit('CTRT', 0, 1, 5)), 'CTRT completed'); is('keeps a full stop', pick('We did CT RT.', hit('CTRT', 2, 3, 5)), 'We did CTRT.'); is('drops the dots', pick('C.R.S. was done', hit('CRS', 0, 0, 3)), 'CRS was done');
is('close sound', pick('TRS was done', hit('CRS', 0, 0, 1.2)), 'CRS was done'); is('a tablet name is never turned into a term', [pick('Peticort 6 tablet', hit('PET CT', 0, 0, 1)), pick('Cardiva 6.25', hit('CVA', 0, 0, 1)), pick('tablet Olaan daily', hit('ALND', 1, 1, 1)), pick('Seya 5 mg', hit('CEA', 0, 0, 1))], ['Peticort 6 tablet', 'Cardiva 6.25', 'tablet Olaan daily', 'Seya 5 mg']);
is('a word is not turned into a spelled short form', [pick('a Picle view', hit('PCL', 1, 1, 1)), pick('Cbrath was dilated', hit('CBD', 0, 0, 1)), pick('PCN was tight', hit('PCL', 0, 0, 1))], ['a Picle view', 'CBD was dilated', 'PCL was tight']);
is('keeps the plural', [pick('two x-rays were taken', hit('X-ray', 1, 1, 0.4)), pick('the lymph node was small', hit('lymph nodes', 1, 2, 3))], ['two X-rays were taken', 'the lymph node was small']);
is('a value or a time after a term is fine', [pick('BSA 4.5 today', hit('PSA', 0, 0, 1)), pick('MACT 6 cycles done', hit('NACT', 0, 0, 1)), pick('TRS 2 months back', hit('CRS', 0, 0, 1))], ['PSA 4.5 today', 'NACT 6 cycles done', 'CRS 2 months back']); is('two close short forms: keeps what was heard', pick('SMB was free', hit('SMV', 0, 0, 1.7), hit('SMA', 0, 0, 2.5)), 'SMB was free');
is('never replaces a drug', pick('Lyrica given now', hit('LAR', 0, 0, 0)), 'Lyrica given now'); is('never replaces a side', pick('left MRM done', hit('LFT', 0, 0, 0)), 'left MRM done'); is('never replaces a number', pick('10 mm port', hit('TEP', 0, 0, 0)), '10 mm port');
is('one wrong word in a set phrase', pick('Port painted and draped', hit('parts painted and draped', 0, 3, 5)), 'parts painted and draped'); is('protects common words', pick('the lab was clean', hit('D lap', 0, 1, 2.6)), 'the lab was clean');
// A year that cannot be right: the best possible one is taken by its sound and must be confirmed
{ const tok = ['<b>', '<s>', '</s>', '<u>', '▁', '2', '0', '7', '6', '▁dis', 'ember', '▁in'], V = tok.length, now = new Date().getFullYear(), seq = [['2'], ['0'], ['7', '2'], ['6'], ['▁dis'], ['ember']], T = seq.length * 2, lp = new Float32Array(T * V).fill(-12);
  seq.forEach(([a, b], i) => { lp[i * 2 * V + tok.indexOf(a)] = -0.2; if (b) lp[i * 2 * V + tok.indexOf(b)] = -2; lp[(i * 2 + 1) * V] = -0.01; }); const r = read(compile(tok), lp, T, V, tok, { level });
  if (now >= 2025 && now < 2070) is('2076 disember', r, { text: '2026 December', guess: [['2076', '2026']] }); }
is('no month out of nothing', pick('.', hit('in January', 0, 0, 3)), '.'); is('may stays a word', pick('may be done', hit('May', 0, 0, 0.1)), 'may be done');
console.log(bad ? bad + ' FAILED' : 'all term tests pass'); process.exit(bad ? 1 : 0);
