import { british } from '../js/british.js';
import { polish } from '../js/commands.js';
import { flat } from '../js/terms.js';
import { load, isKnown, doubts } from '../js/check.js';
import { readFileSync } from 'fs';
let bad = 0; const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('FAILED', name, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };
load(readFileSync(new URL('../model/words.txt', import.meta.url), 'utf8'));
const to = t => t.split(' ').map(w => british(w, isKnown)).join(' ');
is('British spelling', to('Hemostasis hemodynamically ischemic nonischemic esophagectomy gastroesophageal transesophageal lymphedema leukemia anemic dyspnea diarrheal cecum fecal pediatric gynecological tumors goiter centimeters theater appendectomy maneuvered anesthetized'),
  'Haemostasis haemodynamically ischaemic nonischaemic oesophagectomy gastro-oesophageal transoesophageal lymphoedema leukaemia anaemic dyspnoea diarrhoeal caecum faecal paediatric gynaecological tumours goitre centimetres theatre appendicectomy manoeuvred anaesthetized');
const same = 'systemic chemotherapy chemically erythema epidemic academic diameter oximeter thermometer hemicolectomy hemithorax pneumonia estradiol laboratory colorectal defecation tumorigenic petiole anaemia oedema oesophagus Hemovac Hemolok mathematics semen seminoma';
is('words that must stay', to(same), same);
is('in a sentence', polish('Patient hemodynamically stable, 5 x 4 cm tumor near the esophagus'), 'Patient haemodynamically stable, 5 × 4 cm tumour near the oesophagus');
is('nothing new becomes doubtful', doubts(polish('gastroesophageal reflux, tracheoesophageal fistula, hemodynamically stable, ischemic colitis, hypovolemia')).map(d => d.word), []);
is('both spellings count as one word', ['oesophagectomy', 'gastro-oesophageal', 'anaemia', 'dyspnoea', 'tumour'].map(flat), ['esophagectomy', 'gastroesophageal', 'anemia', 'dyspnea', 'tumor']);
console.log(bad ? bad + ' FAILED' : 'all British spelling tests pass'); process.exit(bad ? 1 : 0);
