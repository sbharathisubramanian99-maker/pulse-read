// Can the app know from its own certainty whether a second reading is needed?
import fs from 'fs';import {load,tokens} from './app.mjs';const S=JSON.parse(fs.readFileSync('ev/cutpol.json')),V=512;
const conf=lp=>{const T=lp.length/V,o=[];let p=-1,best=0;for(let t=0;t<T;t++){let m=0;for(let v=1;v<V;v++)if(lp[t*V+v]>lp[t*V+m])m=v;const q=Math.exp(lp[t*V+m]);if(m>3){if(m===p)o[o.length-1].p=Math.max(o[o.length-1].p,q);else o.push({t:tokens[m],p:q})}p=m}
 const w=[];for(const x of o){if(x.t.startsWith('▁')||!w.length)w.push({s:x.t,p:x.p});else{w[w.length-1].s+=x.t;w[w.length-1].p=Math.min(w[w.length-1].p,x.p)}}return w};
// frames where the best guess is not sure, even if it is silence: a lost word shows up there
const holes=lp=>{const T=lp.length/V;let n=0;for(let t=0;t<T;t++){let b=0;for(let v=4;v<V;v++)b+=Math.exp(lp[t*V+v]);let m=0;for(let v=1;v<V;v++)if(lp[t*V+v]>lp[t*V+m])m=v;if(m<4&&b>.25)n++}return n};
for(const s of S){const c=[],h=[];for(let k=0;k<s.n;k++){const lp=load(`ev/cutp/${s.i}-${k}.bin`);c.push(...conf(lp));h.push(holes(lp))}s.conf=c.map(x=>x.p);s.hole=h.reduce((a,b)=>a+b,0);s.empty=s.p.filter(t=>!t.trim()).length}
const words=S.reduce((a,s)=>a+s.ref.length,0),speech=S.reduce((a,s)=>a+s.total,0),show=(n,f)=>{const q=S.filter(f),e=S.reduce((a,s)=>a+(f(s)?s.ew:s.ep),0);console.log(n.padEnd(46),'read again',String(q.length).padStart(4),'| words wrong',(100*e/words).toFixed(2)+'%','| extra reading',(100*q.reduce((a,s)=>a+s.total,0)/speech).toFixed(0)+'%')};
const now=s=>!(s.most>4&&s.most>s.total*.8);show('as now',now);show('mean under 4 s',s=>now(s)&&s.total/s.n<4);
for(const th of [.4,.5,.6,.7,.8,.9])for(const n of [1,2])show(`mean under 4 s and ${n}+ words under ${th}`,s=>now(s)&&s.total/s.n<4&&s.conf.filter(p=>p<th).length>=n);
for(const share of [.05,.1,.15,.2])show(`mean under 4 s and ${share*100}% of words under .7`,s=>now(s)&&s.total/s.n<4&&s.conf.filter(p=>p<.7).length>=share*s.conf.length);
fs.writeFileSync('ev/cutconf.json',JSON.stringify(S.map(s=>({i:s.i,n:s.n,total:s.total,ep:s.ep,ew:s.ew,ref:s.ref.length,conf:s.conf.map(p=>+p.toFixed(3)),hole:s.hole}))));
// what a clean, slow reader sees: computer voices speaking the same way
