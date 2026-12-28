// Op note terms the engine listens for. It compares the sound of what was said with each of these and
// uses the term only when it is almost as likely as the model's own reading. Drug names are left out on
// purpose: a drug must never be swapped for a similar-sounding one.
export const TERMS = `PET CT|PET CT scan|CT scan|CECT|CECT abdomen|NCCT|HRCT|MRI|MRI brain|MRCP|ERCP|USG|USG abdomen|X-ray|chest X-ray|ECG|2D echo|FNAC|biopsy|frozen section|histopathology
CBC|LFT|RFT|INR|HbA1c|TSH|CEA|CA 125|HIV|HBsAg
supine position|prone position|lithotomy position|lateral position|Trendelenburg position|Lloyd-Davies position
general anaesthesia|spinal anaesthesia|epidural anaesthesia|local anaesthesia|regional block|under GA|under SA
midline incision|Pfannenstiel incision|McBurney incision|Lanz incision|Kocher incision|umbilical port|epigastric port|pneumoperitoneum|Veress needle|trocar
laparoscopic cholecystectomy|open cholecystectomy|laparoscopic appendicectomy|appendicectomy|hernioplasty|herniorrhaphy|thyroidectomy|mastectomy|haemorrhoidectomy|fistulectomy|gastrectomy|colectomy|hemicolectomy|splenectomy|Whipple procedure|exploratory laparotomy|adhesiolysis|incision and drainage|debridement
LSCS|hysterectomy|TAH BSO|myomectomy|salpingectomy|oophorectomy|tubal ligation|dilatation and curettage
TURP|TURBT|PCNL|URSL|DJ stent|DJ stenting|nephrectomy|orchidopexy|circumcision
ORIF|CRIF|K-wire fixation|total knee replacement|total hip replacement|arthroscopy|plating|nailing
tonsillectomy|adenoidectomy|septoplasty|FESS|mastoidectomy|tympanoplasty|tracheostomy|craniotomy|CABG|angioplasty|phacoemulsification
gallbladder|cystic duct|cystic artery|common bile duct|Calot's triangle|appendix|caecum|sigmoid colon|transverse colon|rectum|omentum|peritoneum|rectus sheath|subcutaneous tissue|uterus|urinary bladder|ureter|inferior vena cava|lymph nodes
Vicryl|Prolene|Ethilon|Monocryl|silk|mesh|stapler|clips|Foley catheter|Ryle's tube|Romovac drain|abdominal drain|chest tube
haemostasis achieved|haemostasis secured|blood loss|wound closed in layers|done outside|once daily|twice daily|thrice daily|skin closed|skin stapled|sterile dressing applied|counts correct|specimen sent for histopathology|procedure uneventful|patient tolerated the procedure well|shifted to recovery|parts painted and draped
nil by mouth|IV fluids|IV antibiotics`.split(/[|\n]/);
// Short forms the engine listens for. They stay short forms: nothing is written out in full.
export const SHORT = `D lap|lap chole|CRS|HIPEC|CRS HIPEC|CRS and HIPEC|CRS with HIPEC|PCI|UGI endoscopy|UGIE|OGD|OGD scopy|EUS|CBD|CBD stone|CBD stent|CHD|IVC|SVC|SMA|SMV|IMA|IMV|GDA|CHA|RLN|IJV|SCM
TEP|TAPP|IPOM|MIPH|EUA|LAR|ULAR|APR|TME|IPAA|LSG|RYGB|MRM|BCS|WLE|SLNB|ALND|PLND|BPLND|RPLND|SOHND|SSG|STSG|FTSG|PMMC flap|LD flap|ALT flap|DIEP flap|TRAM flap
NACT|CTRT|CCRT|EBRT|HPE|IHC|FNA|GIST|HCC|RCC|SCC|BCC|TCC|GBC|TNBC|CEMRI|PSMA PET|PSMA PET CT|DOTA PET CT|FDG PET CT|PET MRI|CECT chest|CECT neck|MRI pelvis|USG neck|BIRADS|TIRADS|PIRADS|CA 19-9|CA 15-3|AFP|LDH|ECOG
LUTS|BPH|AUR|PVR|PSA|TRUS|TRUS biopsy|RGU|MCU|KUB|X-ray KUB|CT KUB|NCCT KUB|PUJ|PUJ obstruction|VUJ|PUV|RIRS|ESWL|RARP|SPC|UTI|CKD|AKI
HTN|T2DM|CAD|COPD|DVT|CVA|TIA|IHD|RHD|PVD|OSA|BMI|GCS|CVS|CNS|JVP|DRE|POD|EBL|NBM|NPO|ICD|PRBC|FFP|TPN|RTA|ICU|SICU|HDU|LMA|CVP|NG tube|NJ tube|KFT|ESR|CRP|ABG|PTH
TKR|THR|ACL|PCL|DHS|PFN|DCP|LCP|AVN|CTEV|POP slab|BK amputation|AK amputation|TLH|LAVH|NDVH|BSO|NVD|FTND|LMP|EDD|PPH|APH|PIH|GDM|IUGR|IUCD|MTP|HSG|PCOS|PCOD|AUB|LEEP|LLETZ
CSOM|DNS|SMR|PTA|VP shunt|EVD|ICP|SDH|EDH|SAH|TLIF|ACDF|AVR|MVR|DVR|PTCA|LIMA|ECMO|IABP|VATS|LVEF|SICS|PCIOL`.split(/[|\n]/);
// Short forms that are too short, or too risky, to change by sound. They only count as correct words.
const ONLY = 'PIPEC GA SA EA LA OT BP PR RR HR PV PA PS RS DM TB MI AF PE PD VH AR LN GB GJ JJ FJ HJ PJ DJ LD RT CT IV IM SC ID OD BD TDS TID QID HS SOS STAT PO NS RL IU CC ER HER LVI PNI NET NEC CA MR US UV AP BA BE BK AK NG NJ VP PT AST ALT ALP SGOT SGPT HDL LDL VLDL HCV ASA NYHA TNM AJCC FIGO NAD LAD RCA LCX TTE TEE DLC TLC RBS FBS PPBS OPD IPD ETT EMG NCV EEG DSA MRA MRV CTA PTBD PEG PTC DJS AIDS'.split(' ');
export const SHORTS = new Set([...TERMS, ...SHORT, ...ONLY].flatMap(t => t.split(/[^A-Za-z]+/)).filter(w => /^[A-Z]{2,}$/.test(w)));
// Other ways the model writes the sound of a term. Only ones that make no sense in an op note.
const SAY = {
  'PET CT': ['pad CT', 'pat CT', 'bet CT', 'wet CT', 'bed CT', 'pet city', 'PE CT'], 'D lap': ['D-lap', 'Dlap', 'dee lap', 'de lap', 'delab', 'dlab'], 'lap chole': ['lap coli', 'lap cole', 'lap koli'],
  LUTS: ['lats', 'lutz', 'lutts'], HIPEC: ['hi pec', 'hypec', 'hi peck', 'hipeck', 'hpeck', 'hipac', 'hi pack', 'hypack', 'hipex', 'hypex', 'ipec', 'ipick', 'ipic'], 'UGI endoscopy': ['UTI endoscopy'],
  TPN: ['TP and'], PCNL: ['PC and L'], SLNB: ['SL and B'], ALND: ['AL and D'], RPLND: ['RPL and D'], FNAC: ['F and AC'], NDVH: ['and DVH'], TKR: ['TK are'], THR: ['TH are'],
};
// Short forms that sound like everyday words. Here the words around them decide.
const LAP = "(?:the|d|de|dee)[ -]?la[bp]|delab|dlab|dilap";
const AROUND = [
  [/\b(history of|present(?:ed|s|ing) with|compla(?:ints?|ins|ined|ining) of) (?:lots|lats|laps|lads|las|la|last|lutes|loots|lust|lutz|let'?s|lux)(?= (?:since|for|and|with|due|from|on)\b|[ ]*[.,{]|$)/gi, '$1 LUTS', 'LUTS'],
  [/\b(had|has|having|with|no|severe|moderate|mild) (?:lots|lats|las|la|lets|lutes|loots|lutz)(?= (?:since|for|due)\b|[ ]*[.,{]|$)/gi, '$1 LUTS', 'LUTS'],
  [/\b(had|has|having|with) last(?= (?:since|for)\b)/gi, '$1 LUTS', 'LUTS'],
  [/\b(left|right|bilateral) [BT]K on(?= (?:last|in|done|under)\b)/gi, '$1 TKR', 'TKR'],
  [/\bZRS\b/g, 'CRS', 'CRS'],
  [/\bCRSN (?=h[iy]p(?!erth)|h[aeiy]{1,2}p[aei](?:ck?|k|x|q)s?\b|ip[aei]c)/gi, 'CRS and ', 'CRS'],
  [/\b(CRS(?: and| with| plus)?) (?:h[iy]p(?!erth)|ip[aei]c)[a-z]*/gi, '$1 HIPEC', 'HIPEC'],
  [new RegExp(`\\b(plan(?:ned)? for|posted for|underwent|status post|previous) (?:${LAP})\\b(?! (?:chole|append|pads?|sponge|report|test|value))`, 'gi'), '$1 D lap', 'D lap'],
  [new RegExp(`(^|[.,}] *|\\band )(?:${LAP})(?= (?:(?:and|with) (?:biopsy|proceed|staging)|followed by|(?:was |is )?(?:done|performed)|findings)\\b)`, 'gi'), '$1D lap', 'D lap'],
  [new RegExp(`(^|[.,}] *|\\band )(?:${LAP})(?= (?:show(?:s|ed|ing)|revealed)\\b[^.{]*(?:nodul|perito|ascit|deposit|metast|\\bmets|oment|adhes|disease|free fluid))`, 'gi'), '$1D lap', 'D lap'],
  [/(?<!\b(?:tablets?|tab|injection|inj|capsules?|cap)[.,]? )\bh[aeiy]{1,2}p[aei](?:ck?|k|x|q)s?\b(?! ?ct| \d)/gi, 'HIPEC', 'HIPEC'],
  [/\bPCD\b(?=[^.{]*\b(?:show(?:s|ed|ing)?|uptake|avid|metabolic|SUV|scan)\b)/g, 'PET CT', 'PET CT'],
  [/(?<=\b(?:CT|C?E?CT|NCCT|HRCT|MRI|scan|biopsy|scopy|endoscopy|UGIE|colonoscopy|echo|FNAC|USG|TRUS|RGU|MCU|IVP|HSG|surgery|lap|MRCP|ERCP|X-ray|procedure|chemotherapy|HPE|IHC)[.,]? )(?:then|the|than) (?=outside\b)/gi, 'done '],
  [/\band BM(?= (?:for|from|since|till|until|overnight|status)\b)/g, 'NBM', 'NBM'],
  [/\bthen(?= *\{ *full ?stop *\})/gi, 'done'],
];
// Months, which the speech model hears badly. "in" often runs into them. May and March are also ordinary words, so they only count next to a year.
const MONTH = { January: ['januy', 'januery'], February: ['febry', 'febri', 'febuary', 'febrary'], March: ['mach', 'mch', 'marsh', 'ma', 'mac', 'mar', 'much'], April: ['apil'], May: ['me'], June: [], July: [], August: ['agas', 'ogas', 'agust', 'ogust'], September: ['septemba', 'setember', 'septembr'], October: ['octoba', 'octobr'], November: ['novemba', 'novembr'], December: ['desember', 'desemba', 'dissember', 'dissemba', 'disember', 'dsemba', 'dsember', 'thissember', 'thissemba', 'this ember', 'this sember', 'the sember', 'decemba'] };
export const SPOKEN = ['comma', 'full stop', 'new line', 'next line', 'new paragraph', 'next point', 'next section', 'delete that', 'open bracket', 'close bracket', 'question mark'];

const US = [[/anaesth/g, 'anesth'], [/haem/g, 'hem'], [/oedema/g, 'edema'], [/-?oesoph/g, 'esoph'], [/oestrog/g, 'estrog'], [/caec/g, 'cec'], [/caesar/g, 'cesar'], [/faec/g, 'fec'], [/paediat/g, 'pediat'], [/gynaec/g, 'gynec'], [/orthopaed/g, 'orthoped'], [/aemi(?=as?(?![a-z])|cs?(?![a-z]))/g, 'emi'], [/rrhoe/g, 'rrhe'], [/pnoe/g, 'pne'], [/aetiol/g, 'etiol'], [/tumour/g, 'tumor'], [/colour/g, 'color'], [/appendicectom/g, 'appendectom']];
const forms = t => { const s = new Set([t]), u = US.reduce((a, [x, y]) => a.replace(x, y), t); s.add(u); for (const x of [...s]) { if (/[ -]/.test(x) && /[A-Z]{2}/.test(x)) { s.add(x.replace(/ /g, '-')); s.add(x.replace(/[ -]/g, '')); s.add(x.replace(/ (?=[A-Z]{2})/, '/')); } if (x.includes('-')) s.add(x.replace(/-/g, ' ')); } return [...s]; };

// Prepares every way the model could spell a term from its word pieces.
export function compile(tokens, extra = [], only = false) {
  const low = tokens.map(t => t.toLowerCase()), first = new Map();
  low.forEach((t, v) => { if (v > 3 && t) { if (!first.has(t[0])) first.set(t[0], []); first.get(t[0]).push(v); } });
  const build = (write, text) => {
    const s = '▁' + text.toLowerCase().replace(/ /g, '▁'), arcs = [], into = Array.from({ length: s.length + 1 }, () => []);
    for (let i = 0; i < s.length; i++) for (const v of first.get(s[i]) || []) if (s.startsWith(low[v], i)) { into[i + low[v].length].push(arcs.length); arcs.push([i, i + low[v].length, v]); }
    return { write, key: flat(write), n: s.length, size: text.replace(/[^a-z0-9]/gi, '').length, arcs, into };
  };
  const list = []; for (const t of new Set(only ? extra : [...TERMS, ...SHORT, ...extra])) for (const f of [...forms(t), ...(SAY[t] || [])]) list.push(build(t, f));
  if (only) return list;
  for (const [m, L] of Object.entries(MONTH)) for (const f of [m, ...L]) { list.push(build(m, f)); list.push(build('in ' + m, 'in' + f)); }
  for (const c of SPOKEN) { list.push(build(`{${c}}`, `{${c}}`)); list.push(build(`{${c}}`, c)); }
  ORDINAL.forEach((w, i) => { for (const f of [w, nth(i + 1)]) for (const [a, b] of [['', ''], ['on ', 'on']]) list.push({ ...build(a + nth(i + 1), b + f), day: true }); });
  return list;
}
// Days of a date, "3rd" or "on third". They are only looked for next to a month.
const ORDINAL = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' '); for (let i = 1; i < 10; i++) ORDINAL.push('twenty ' + ORDINAL[i - 1]); ORDINAL.push('thirtieth', 'thirty first');
const nth = n => n + (n % 10 > 3 || !(n % 10) || (n > 10 && n < 14) ? 'th' : ['st', 'nd', 'rd'][n % 10 - 1]);
const isMonth = w => /^(?:in ?)?(?:January|February|March|April|May|June|July|August|September|October|November|December)[.,]?$/.test(w || ''), lone = w => /^(?:in )?(?:March|May)$/.test(w);
export const flat = t => US.reduce((a, [x, y]) => a.replace(x, y), t.toLowerCase()).replace(/[^a-z0-9]/g, '');
// A word that stands where a drug name stands ("tablet X", "X 6.25", "X 40 mg") is never turned into an op note term, even when the drug is not in the list.
const FORM = /^(?:tablets?|tab|injections?|inj|capsules?|cap|syrup|syp|ointment|cream|gel|drops?|infusion|suspension|nebuli[sz]ation|neb)[.,]?$/i, DOSE = /^\d+(?:[.,/]\d+)*(?:mg|mcg|g|gm|ml|iu|units?)?[.,]?$/i, UNIT = /^(?:mg|mcg|g|gm|grams?|ml|iu|units?|tablets?|tab|capsules?|cap|injections?|inj|syrup|cream|gel|ointment|drops?|suspension|sr|xl|cr|od|bd|tds|once|twice|thrice|daily|iv|im|sc)\b/i;
const VALUE = /^(?:GCS|BMI|LVEF|PSA|CEA|AFP|LDH|TSH|INR|HbA1c|CA .*|ECOG|BIRADS|TIRADS|PIRADS|POD|ESR|CRP|PTH)$/, BUILT = new Set([...TERMS, ...SHORT]);
const drugPlace = (h, words) => { const at = k => words[k]?.s || '', next = at(h.to + 1); return FORM.test(at(h.from - 1)) || (DOSE.test(next) && !/^(?:EBL|blood loss)$/.test(h.term.write) && (UNIT.test(at(h.to + 2)) || /[a-z]/i.test(next) || (/\d[.]\d/.test(next) && !VALUE.test(h.term.write)))); };
// Short forms that are said as a word. All others are said letter by letter, so the model must have heard letters: two capitals, or a start that no word has ("Cbrath" for CBD).
const SPOKEN_FORM = new Set('HIPEC LUTS TEP TAPP IPOM MIPH LAR ULAR GIST BIRADS TIRADS PIRADS TRUS RIRS RARP CABG FESS TURP TURBT VATS LEEP LLETZ LIMA ECMO ECOG TLIF SICS PCOS PCOD NACT AIDS'.split(' '));
const letters = h => /^[A-Z]{2,}$/.test(h.term.write) && !SPOKEN_FORM.has(h.term.write);
const spelled = said => (said.match(/[A-Z]/g) || []).length > 1 || /(?:^| )(?![bcfgps]l|[bcdfgpt]r|[cgpstw]h|kn|gn|ps|pn|s[ckmnpqtw]|[dt]w|wr|rh)[b-df-hj-np-tv-xz]{2}/i.test(said);
const KEEP = /^(left|right|bilateral|no|not|nil|without|.*\d.*)$/i; // words that must never be replaced by a different one

// lp: log probabilities, T frames of V pieces. Pieces 0 to 3 are silent. Returns the words as the model
// wrote them, and every place where a term fits: hits with a cost of 0 fit exactly.
export function find(list, lp, T, V, tokens, limit = 14, path = null) {
  const best = new Float64Array(T), quiet = new Float64Array(T), words = []; let prev = -1;
  for (let t = 0; t < T; t++) {
    const o = t * V; let b = 0; for (let v = 1; v < V; v++) if (lp[o + v] > lp[o + b]) b = v;
    best[t] = lp[o + b]; quiet[t] = Math.max(lp[o], lp[o + 1], lp[o + 2], lp[o + 3]) - best[t]; if (path) b = path[t];
    if (b !== prev && b > 3) { if (tokens[b][0] === '▁' || !words.length || (/^[a-z]/i.test(tokens[b]) && /^(19|20)\d\d$/.test(words[words.length - 1].s))) words.push({ s: tokens[b].replace(/▁/g, ''), a: t, z: t }); else { const w = words[words.length - 1]; w.s += tokens[b]; w.z = t; } } else if (b === prev && b > 3) words[words.length - 1].z = t;
    prev = b;
  }
  const W = words.length, hits = []; if (!W) return { words, hits };
  // Something that may be a year: 2026, 20:26 or 20/26. A year after the next one is impossible in a note, so the best possible one is taken by its sound.
  const top = new Date().getFullYear() + 1;
  for (const w of words) {
    const m = /^(19|20)[:/.]?(\d\d)[.,]?$/.exec(w.s); if (!m) continue; w.year = +(m[1] + m[2]); if (w.year <= top) continue;
    const at = []; let p = -1; for (let t = w.a; t <= w.z; t++) { const o = t * V; let b = 0; for (let v = 1; v < V; v++) if (lp[o + v] > lp[o + b]) b = v; if (b !== p && /^\d$/.test(tokens[b])) at.push(t); p = b; }
    const near = (t, d) => { const v = tokens.indexOf(d); let s = -1e9; for (let k = Math.max(0, t - 1); k <= Math.min(T - 1, t + 1); k++) s = Math.max(s, lp[k * V + v]); return s; };
    let s = -1e9, y = 0; if (at.length === 4) for (let c = 2000; c <= top; c++) { const d = String(c), x = near(at[2], d[2]) + near(at[3], d[3]); if (x > s) { s = x; y = c; } } w.year = y;
  }
  const opens = new Int32Array(T).fill(-1), ends = new Int32Array(T).fill(-1), X = -1e9, dead = -limit;
  words.forEach((w, j) => { for (let t = j ? words[j - 1].z + 1 : 0; t <= w.a; t++) opens[t] = j; ends[j + 1 < W ? words[j + 1].a - 1 : T - 1] = j; });
  for (const term of list) {
    if (term.day && !hits.some(h => isMonth(h.term.write))) continue;
    const { n, arcs, into } = term, A = arcs.length, f8 = k => new Float64Array(k), i4 = k => new Int32Array(k);
    let [b, nb, a, na, fb, gb, fa, ga] = (term.mem ||= [f8(n + 1), f8(n + 1), f8(A), f8(A), i4(n + 1), i4(n + 1), i4(A), i4(A)]), alive = false; b.fill(X); a.fill(X);
    for (let t = 0; t < T; t++) {
      const o = t * V, open = opens[t];
      if (open >= 0) {
        if (!alive && t + 1 < T && opens[t + 1] === open && !arcs.some(([i, , v]) => !i && lp[o + v] - best[t] > dead)) continue;
        b[0] = 0; fb[0] = open; alive = true;
      }
      if (!alive) continue; alive = false;
      for (let i = 0; i <= n; i++) { let m = b[i], f = fb[i]; for (const k of into[i]) if (a[k] > m) { m = a[k]; f = fa[k]; } m = m > dead ? m + quiet[t] : X; if (m > dead) { gb[i] = f; alive = true; } else m = X; nb[i] = m; }
      for (let k = 0; k < A; k++) {
        const i = arcs[k][0], v = arcs[k][2]; let m = a[k], f = fa[k]; if (b[i] > m) { m = b[i]; f = fb[i]; } for (const e of into[i]) if (a[e] > m && arcs[e][2] !== v) { m = a[e]; f = fa[e]; }
        m = m > dead ? m + lp[o + v] - best[t] : X; if (m > dead) { ga[k] = f; alive = true; } else m = X; na[k] = m;
      }
      [b, nb, a, na, fb, gb, fa, ga] = [nb, b, na, a, gb, fb, ga, fa];
      if (ends[t] >= 0) { let m = b[n], f = fb[n]; for (const k of into[n]) if (a[k] > m) { m = a[k]; f = fa[k]; } if (m > dead && f <= ends[t]) hits.push({ term, cost: -m, from: f, to: ends[t] }); }
    }
  }
  return { words, hits };
}

// Decides which terms to use. level(word) says how strongly a word is protected (see check.js).
export function choose({ words, hits: all }, { whole = 12, part = 7, per = 2, margin = 2, short = 2, common = 2, rare = 4, level = () => 0, log } = {}) {
  const W = words.length, hits = all.map(h => {
    const said = words.slice(h.from, h.to + 1).map(w => w.s).join(' '), same = flat(said) === h.term.key, full = h.from === 0 && h.to === W - 1, list = said.split(/\s+/);
    let limit = Math.min(full ? whole : part, h.term.size < 4 ? short : per * (h.term.size - 1));
    const L = list.map(w => { const p = w.replace(/^[^\w]+|[^\w]+$/g, ''); return p.length > 1 && !/[{}\d]/.test(w) ? level(p) : 0; });
    // One wrong word in a set phrase, such as "port painted and draped"
    const own = h.term.write.split(' '), near = own.length > 2 && own.length === list.length && own.filter((w, i) => flat(w) === flat(list[i])).length === own.length - 1;
    const date = isMonth(h.term.write) && (words[h.to + 1]?.year || words[h.from - 1]?.year); // a month next to a year is hardly ever anything else
    if (isMonth(h.term.write) && !date) limit = Math.min(limit, 4); if (h.term.write[0] !== '{' && said.replace(/[^a-z]/gi, '').length < (date ? 1 : 2)) limit = -1;
    if (L.includes(3) || (lone(h.term.write) && !date)) limit = -1; else if (near) limit = part; else if (date) limit = lone(h.term.write) ? 4 : 9; else if (!L.includes(0)) limit = Math.min(limit, L.includes(2) ? common : rare); // drug names are never replaced, and real words only when the sound is very close
    if (h.term.day) { const next = h.to + 1; limit = !(isMonth(words[next]?.s) || all.some(o => o.from === next && o.cost <= 9 && isMonth(o.term.write))) ? -1 : L.includes(0) ? 9 : 2; }
    if (!same && BUILT.has(h.term.write) && (drugPlace(h, words) || (letters(h) && !spelled(said)))) limit = -1; else if (!same && h.term.size < 5 && SPOKEN_FORM.has(h.term.write) && h.term.write !== 'LUTS' && !spelled(said)) limit = Math.min(limit, 3);
    return { ...h, said, same, full, limit, date, kept: list.some(w => KEEP.test(w.replace(/[^\w]/g, ''))) };
  });
  const good = hits.filter(h => !(lone(h.term.write) && !h.date) && (h.full || h.term.write[0] !== '{') && (h.same || (h.cost <= h.limit && !h.kept))
    && !hits.some(o => o.term.key !== h.term.key && o.from <= h.to && o.to >= h.from && o.cost < h.cost + margin && !h.same && !(h.date && !isMonth(o.term.write)) && !(h.from <= o.from && h.to >= o.to && h.term.key.includes(o.term.key)) && !(o.from <= h.from && o.to >= h.to && o.term.key.includes(h.term.key))));
  good.sort((x, y) => (x.cost - x.term.size * 0.6) - (y.cost - y.term.size * 0.6));
  const used = new Uint8Array(W), out = words.map(w => w.s);
  for (const h of good) {
    let free = true; for (let j = h.from; j <= h.to; j++) if (used[j]) free = false; if (!free) continue;
    used.fill(1, h.from, h.to + 1); const tail = /[{}]/.test(h.term.write) || /^(?:[A-Z]\.){2,}$/.test(h.said) ? '' : /[.,;:]$/.exec(h.said)?.[0] || ''; let write = h.term.write;
    if (h.same && /^[a-z]/.test(write)) write = h.said.replace(/[.,;:]$/, ''); // already right: keep it as it was written
    if (flat(h.said) === h.term.key + 's' && !/s$/i.test(write)) write += 's'; // lymph nodes, X-rays
    out[h.from] = write + tail; for (let j = h.from + 1; j <= h.to; j++) out[j] = ''; log?.push({ ...h, write });
  }
  words.forEach((w, j) => { // years next to a month, or after words such as "in" or "since"
    if (!w.year) return; const at = (k, by) => { for (k += by; k >= 0 && k < W; k += by) if (out[k]) return out[k]; return ''; }, before = at(j, -1);
    if (!isMonth(before.split(' ').pop()) && !isMonth(at(j, 1).split(' ')[0]) && !(w.year > 1949 && /^(?:in|since|dated|year|from|till|until)$/i.test(before))) return;
    const tail = /[.,]$/.exec(w.s)?.[0] || ''; if (flat(w.s) !== String(w.year)) log?.push({ said: w.s, write: String(w.year), cost: 3, term: { key: String(w.year) } }); out[j] = w.year + tail;
  });
  return out.filter(Boolean).join(' ').replace(/\b(\d{1,2}(?:st|nd|rd|th)?)[.,] (?=(?:January|February|March|April|May|June|July|August|September|October|November|December)\b)/g, '$1 ').trim() || words.map(w => w.s).join(' ').trim();
}
// Returns the text, and what was decided by sound or by the words around it: [what the model wrote, what the app wrote].
// path: the piece of each frame as the language guide reads it, check: places where it disagreed about a number or a name.
// mend(words): repairs for what is no word at all, as [heard, written].
export function read(list, lp, T, V, tokens, { log = [], seen, path, check = [], mend = () => [], ...o } = {}) {
  const f = find(list, lp, T, V, tokens, 14, path);
  seen?.(f.words); const plain = choose(f, { ...o, log }), r = around(plain), mended = mend(f.words.filter(w => w.s)).filter(([a, b]) => { const was = r.text; r.text = was.replace(new RegExp(`(?<![A-Za-z])${a}(?![A-Za-z])`, 'g'), b); return r.text !== was; });
  return { text: r.text, guess: [...mended, ...log.filter(h => !h.same && h.write[0] !== '{' && !((isMonth(h.write) || h.term.day) && h.cost < 2)).map(h => (isMonth(h.write) ? { ...h, write: h.write.replace('in ', '') } : h)).map(h => [h.said, h.write]), ...r.guess, ...check] };
}
export function around(text) {
  const guess = []; for (const [say, write, short] of AROUND) text = text.replace(say, (...m) => { const now = write.replace('$1', m[1] ?? ''); if (short && flat(now) !== flat(m[0])) guess.push([m[0].trim(), short]); return now; });
  return { text, guess };
}
