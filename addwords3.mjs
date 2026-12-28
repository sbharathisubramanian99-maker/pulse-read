import fs from 'fs'; import { polish } from '/home/user/pulse-read/js/commands.js';
const P = '/home/user/pulse-read/model/words.txt', L = fs.readFileSync(P, 'utf8').trim().split('\n').map(l => l.split(' ')), A = JSON.parse(fs.readFileSync('more/add3.json')), low = new Set(L.flat().map(w => w.toLowerCase())); let n = 0; const v = [];
const add = (i, W) => { for (const w of W) { const u = polish(w).toLowerCase().trim(); for (const x of new Set([w, /^[a-z]+$/.test(u) ? u : w])) if (!low.has(x)) { low.add(x); L[i].push(x); n++; if (x !== w) v.push(x); } } };
add(2, A.med); add(3, A.plain); add(5, [...A.drug, ...A.brands]);
// words already in the list whose British form is not
const more = []; for (const i of [0, 1, 2, 3]) for (const w of [...L[i]]) { const u = polish(w).trim(); if (/^[A-Za-z]+$/.test(u) && u.toLowerCase() !== w.toLowerCase() && !low.has(u.toLowerCase())) { low.add(u.toLowerCase()); L[i].push(u.toLowerCase()); more.push(u); } }
fs.writeFileSync(P, L.map(l => l.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join(' ')).join('\n') + '\n'); console.log('added', n, 'British forms among them', v.length, v.slice(0, 12).join(' '), '| British forms of words already there', more.length, more.slice(0, 40).join(' '), '| now', L.map(l => l.length).join(' '));
