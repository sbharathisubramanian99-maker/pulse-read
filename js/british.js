// The speech model writes American spelling. Indian notes use the British one: haemodynamically, oesophagectomy, ischaemia.
// A word is only changed when its British form is in the word list, so "systemic" or "diameter" can never become a wrong word.
const PRE = '(^|an|anti|auto|carboxy|cryo|crypto|deoxy|dys|endo|extra|hydro|hyper|hypo|intra|iso|met|micro|myo|non|oxy|peri|pneumo|post|pre|pro|pseudo|re|retro|sero|sub|uro)';
const RULES = [[new RegExp(PRE + 'hem(?=[aeo])(?!olok|ovac)'), '$1haem'], [/(?<!syst|(?<!is)ch|phon|acad|end|epid|pand|pol|tot|rac|a)emi(?=as?$|cs?$|cally$)/, 'aemi'], [/(?<=[a-z]o)esoph/, '-oesoph'], [/(?<!o)esoph/, 'oesoph'], [/(?<!o)edema/, 'oedema'], [/^(anti|hyper|hypo|non|post|pro|xeno|phyto)?estrog/, '$1oestrog'], [/pediat/, 'paediat'],
  [/gynec/, 'gynaec'], [/orthoped/, 'orthopaed'], [/anesth/, 'anaesth'], [/^(.*o|post|pre|peri|retro|para|sub)?cec(?=um|a|o)/, '$1caec'], [/cesar/, 'caesar'], [/^(de|non)?fec(?=es$|al)/, '$1faec'], [/rrhe(?=a|i|al)/, 'rrhoe'], [/pne(?=as?$|ic$)/, 'pnoe'],
  [/tumor(?!ig|ous)/, 'tumour'], [/^(dis|un|multi|bi)?color(?!ec|a|i[mz]|a)/, '$1colour'], [/center(?=s?$|p|f)/, 'centre'], [/center(?=ed|ing)/, 'centr'], [/^(multi)?fiber(?!wire)/, '$1fibre'], [/goiter/, 'goitre'], [/^((?:centi|milli|micro|deci|nano)?)liter(?=s?$)/, '$1litre'], [/^((?:sub)?(?:centi|milli|kilo|micro|nano)?)meter(?=s?$)/, '$1metre'], [/(?<![ap])etiol/, 'aetiol'],
  [/maneuver(?=s?$)/, 'manoeuvre'], [/maneuver(?=[aei])/, 'manoeuvr'], [/^labor(?=s?$|ed$|ing$)/, 'labour'], [/^caliber/, 'calibre'], [/^theater/, 'theatre'], [/^appendectom/, 'appendicectom']];
export function british(word, known) {
  const k = word.toLowerCase(); let u = k; for (const [a, b] of RULES) u = u.replace(a, b); if (u === k || !u.split('-').every(p => known(p))) return word;
  return word === word.toUpperCase() ? u.toUpperCase() : word[0] === k[0] ? u : u[0].toUpperCase() + u.slice(1);
}
