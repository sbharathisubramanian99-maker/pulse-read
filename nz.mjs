import fs from 'fs';import {Splitter} from '/home/user/pulse-read/js/audio.js';
const T=(process.argv[2]||'14').split(',').map(Number),N=JSON.parse(fs.readFileSync('nz/list.json')).length,rd=f=>{const b=fs.readFileSync(f);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
for(const k of ['clean','20','15','10','5']){let old=0;const neu=T.map(()=>0),D=[];for(let i=0;i<N;i++){const x=rd(`nz/${i}-${k}.f32`),s=new Splitter(16000);let c=0,hit=0,run=T.map(()=>0),got=T.map(()=>0);const sec=[];let g=[],lo=[];
 for(let a=0;a+1365<=x.length;a+=1365){s.push(x.subarray(a,a+1365));c=s.on&&s.past.length>60&&s.clear<20?c+1:0;if(c===15)hit=1;
  // new: the background is the quietest second of the last 20
  const p=s.past.slice(-3);lo.push(...p.map(v=>v));if(lo.length>=33){const q=lo.filter(v=>v>1e-5).sort((a,b)=>a-b);if(q.length)sec.push(q[Math.floor(q.length/10)]);if(sec.length>20)sec.shift();lo=[]}
  const top=[...s.past].sort((a,b)=>a-b)[Math.floor(s.past.length*.95)],cl=sec.length>2?20*Math.log10(top/Math.min(...sec)):99;if(s.on&&sec.length>2)D.push(cl);T.forEach((t,j)=>{run[j]=s.on&&sec.length>2&&cl<t?run[j]+1:0;if(run[j]===24)got[j]=1})}
 old+=hit;got.forEach((v,j)=>neu[j]+=v)}
 D.sort((a,b)=>a-b);console.log(k.padEnd(6),`old message ${old} of ${N}`,'| new',T.map((t,j)=>`<${t} dB: ${neu[j]}`).join(', '),'| clear dB 10%/50%/90%',[.1,.5,.9].map(p=>D[Math.floor(D.length*p)].toFixed(0)).join('/'))}
