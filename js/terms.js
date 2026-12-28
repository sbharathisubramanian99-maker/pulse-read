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
haemostasis achieved|haemostasis secured|blood loss|wound closed in layers|skin closed|skin stapled|sterile dressing applied|counts correct|specimen sent for histopathology|procedure uneventful|patient tolerated the procedure well|shifted to recovery|parts painted and draped
nil by mouth|IV fluids|IV antibiotics`.split(/[|\n]/);
export const SPOKEN = ['comma', 'full stop', 'new line', 'next line', 'new paragraph', 'next point', 'next section', 'delete that', 'open bracket', 'close bracket', 'question mark'];

const US = [[/anaesth/g, 'anesth'], [/haem/g, 'hem'], [/oedema/g, 'edema'], [/caecum/g, 'cecum'], [/oophor/g, 'oophor'], [/appendicectomy/g, 'appendectomy']];
const forms = t => { const s = new Set([t]), u = US.reduce((a, [x, y]) => a.replace(x, y), t); s.add(u); for (const x of [...s]) { if (/[ -]/.test(x) && /[A-Z]{2}/.test(x)) { s.add(x.replace(/ /g, '-')); s.add(x.replace(/[ -]/g, '')); s.add(x.replace(/ (?=[A-Z]{2})/, '/')); } if (x.includes('-')) s.add(x.replace(/-/g, ' ')); } return [...s]; };

// Prepares every way the model could spell a term from its word pieces.
export function compile(tokens, extra = []) {
  const low = tokens.map(t => t.toLowerCase()), first = new Map();
  low.forEach((t, v) => { if (v > 3 && t) { if (!first.has(t[0])) first.set(t[0], []); first.get(t[0]).push(v); } });
  const build = (write, text, own) => {
    const s = '▁' + text.toLowerCase().replace(/ /g, '▁'), arcs = [], into = Array.from({ length: s.length + 1 }, () => []);
    for (let i = 0; i < s.length; i++) for (const v of first.get(s[i]) || []) if (s.startsWith(low[v], i)) { into[i + low[v].length].push(arcs.length); arcs.push([i, i + low[v].length, v]); }
    return { write, own, key: flat(write), n: s.length, size: text.replace(/[^a-z0-9]/gi, '').length, arcs, into };
  };
  const list = []; for (const t of TERMS) for (const f of forms(t)) list.push(build(t, f)); for (const t of extra) for (const f of forms(t)) list.push(build(t, f, true));
  for (const c of SPOKEN) { list.push(build(`{${c}}`, `{${c}}`)); list.push(build(`{${c}}`, c)); }
  return list;
}
export const flat = t => US.reduce((a, [x, y]) => a.replace(x, y), t.toLowerCase()).replace(/[^a-z0-9]/g, '');
const KEEP = /^(left|right|bilateral|no|not|nil|without|.*\d.*)$/i; // words that must never be replaced by a different one

// lp: log probabilities, T frames of V pieces. Pieces 0 to 3 are silent. Returns the text with terms put in.
export function read(list, lp, T, V, tokens, { whole = 12, part = 7, per = 1.5, margin = 2, real = () => false, log } = {}) {
  const best = new Float64Array(T), quiet = new Float64Array(T), words = []; let prev = -1;
  for (let t = 0; t < T; t++) {
    const o = t * V; let b = 0; for (let v = 1; v < V; v++) if (lp[o + v] > lp[o + b]) b = v;
    best[t] = lp[o + b]; quiet[t] = Math.max(lp[o], lp[o + 1], lp[o + 2], lp[o + 3]) - best[t];
    if (b !== prev && b > 3) { if (tokens[b][0] === '▁' || !words.length) words.push({ s: tokens[b].replace(/▁/g, ''), a: t, z: t }); else { const w = words[words.length - 1]; w.s += tokens[b]; w.z = t; } } else if (b === prev && b > 3) words[words.length - 1].z = t;
    prev = b;
  }
  const W = words.length, plain = () => words.map(w => w.s).join(' ').trim(); if (!W) return '';
  const opens = new Int32Array(T).fill(-1), ends = new Int32Array(T).fill(-1), X = -1e9, dead = -(Math.max(whole, part) + margin), hits = [];
  words.forEach((w, j) => { for (let t = j ? words[j - 1].z + 1 : 0; t <= w.a; t++) opens[t] = j; ends[j + 1 < W ? words[j + 1].a - 1 : T - 1] = j; });
  for (const term of list) {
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
  const said = h => words.slice(h.from, h.to + 1).map(w => w.s).join(' ');
  hits.forEach(h => { h.said = said(h); h.same = flat(h.said) === h.term.key; h.all = h.from === 0 && h.to === W - 1; h.limit = Math.min(h.all ? whole : part, h.term.size < 4 ? 2 : per * (h.term.size - 1));
    if (h.said.split(/\s+/).every(w => { const p = w.replace(/^[^\w]+|[^\w]+$/g, ''); return p.length > 1 && !/[{}\d]/.test(w) && real(p); })) h.limit = Math.min(h.limit, 1); }); // real words are kept, unless it is almost a tie
  const good = hits.filter(h => (h.all || h.term.write[0] !== '{') && (h.same || h.cost <= h.limit) && (h.same || !h.said.split(/\s+/).some(w => KEEP.test(w.replace(/[^\w]/g, ''))))
    && !hits.some(o => o.term.key !== h.term.key && o.from <= h.to && o.to >= h.from && o.cost < h.cost + margin && !h.same && !(h.from <= o.from && h.to >= o.to && h.term.key.includes(o.term.key)) && !(o.from <= h.from && o.to >= h.to && o.term.key.includes(h.term.key))));
  good.sort((x, y) => (x.cost - x.term.size * 0.6) - (y.cost - y.term.size * 0.6));
  const used = new Uint8Array(W), out = words.map(w => w.s);
  for (const h of good) {
    let free = true; for (let j = h.from; j <= h.to; j++) if (used[j]) free = false; if (!free) continue;
    used.fill(1, h.from, h.to + 1); const tail = /[{}]/.test(h.term.write) ? '' : /[.,;:]$/.exec(h.said)?.[0] || ''; let write = h.term.write;
    if (h.same && /^[a-z]/.test(write)) write = h.said.replace(/[.,;:]$/, ''); // already right: keep it as it was written
    out[h.from] = write + tail; for (let j = h.from + 1; j <= h.to; j++) out[j] = ''; log?.push(h);
  }
  return out.filter(Boolean).join(' ').trim() || plain();
}
