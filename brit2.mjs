import fs from 'fs';import {british} from '/home/user/pulse-read/js/british.js';
const P='/home/user/pulse-read/model/words.txt',L=fs.readFileSync(P,'utf8').trim().split('\n').map(l=>l.split(' ')),all=new Set(L.flat().map(w=>w.toLowerCase())),drug=new Set([...L[4],...L[5]].map(w=>w.toLowerCase()));
// forms that an earlier, careless rule made
const unit=/^(?:sub|multi|square)?(?:centi|milli|kilo|micro|nano|deci|deca|hecto|pico|femto)?metres?$/,wrong=w=>/aaem|^ooedem|^ooesoph/.test(w)||(/metres?$/.test(w)&&!unit.test(w))||/^(politre|acadaemia|acadaemic|systaemic)$/.test(w);
const gone=[];for(const i of [0,1,2,3])L[i]=L[i].filter(w=>{const k=w.toLowerCase();if(wrong(k)){gone.push(w);all.delete(k);return false}return true});
const add=[];for(const i of [0,1,2,3])for(const w of [...L[i]]){const k=w.toLowerCase();if(drug.has(k))continue;const u=british(k,()=>true);if(u!==k&&!all.has(u)){all.add(u);L[i].push(u);add.push(k+'>'+u)}}
console.log('removed',gone.length,gone.join(' '));console.log('\nadded',add.length,add.join(' '));if(process.argv[2]==='save'){fs.writeFileSync(P,L.map(l=>l.sort((a,b)=>a<b?-1:a>b?1:0).join(' ')).join('\n')+'\n');console.log(L.map(l=>l.length).join(' '))}
