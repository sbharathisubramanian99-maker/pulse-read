import fs from 'fs';import {polish} from '/home/user/pulse-read/js/commands.js';
const L=fs.readFileSync('/home/user/pulse-read/model/words.txt','utf8').trim().split('\n').map(l=>l.split(' ')),B=new Set(fs.readFileSync('more/words-before4.txt','utf8').split(/\s+/).map(w=>w.toLowerCase())),N=L[2].filter(w=>!B.has(w.toLowerCase()));
console.log(N.length,'new;',N.filter(w=>polish(w).trim().toLowerCase()!==w).slice(0,40).map(w=>w+'>'+polish(w).trim()).join(' '));
console.log(['hemorrhage','hemopericardium','hemangioblastoma','anemias','diarrheal','esophagocolic','leukodystrophy','pediatric','tumor','edema'].map(w=>w+'>'+polish(w).trim()).join(' '));
console.log(N.filter(w=>/^(hem|anem|edem|esoph|fec|cec|gynec|pediat|leuk|diarr|estr|fet)/.test(w)).join(' '));
