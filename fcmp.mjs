// Compares the faster term finder with the one of version 12: the same hits, and the time each takes.
import fs from 'fs'; const [,,folder='realc',n='120']=process.argv; const A=await import('./terms12.js'),B=await import('/home/user/pulse-read/js/terms.js');
const tok=JSON.parse(fs.readFileSync('/home/user/pulse-read/model/model.json')).tokens,V=512,L=[A.compile(tok),B.compile(tok)]; let ta=0,tb=0,fr=0,bad=0,hits=0;
const files=fs.readdirSync('ev/'+folder).filter(f=>f.endsWith('.bin')).sort((a,b)=>parseInt(a)-parseInt(b)); const pick=files.filter((_,i)=>i%Math.ceil(files.length/+n)===0);
for(const f of pick){const b=fs.readFileSync(`ev/${folder}/${f}`),lp=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),T=lp.length/V; if(T!==Math.floor(T)||!T)continue; fr+=T;
 let t=performance.now();const x=A.find(L[0],lp,T,V,tok);ta+=performance.now()-t;t=performance.now();const y=B.find(L[1],lp,T,V,tok);tb+=performance.now()-t;
 const k=h=>JSON.stringify(h.hits.map(h=>[h.term.write,h.cost.toFixed(4),h.from,h.to]).sort()); hits+=x.hits.length; if(k(x)!==k(y)){if(bad++<3)console.log('DIFFERENT',f,x.hits.length,y.hits.length)}}
console.log(pick.length,'recordings,',L[0].length,'spellings,',hits,'hits, different:',bad,'| ms per second of speech: before',(ta/(fr/25)).toFixed(1),'now',(tb/(fr/25)).toFixed(1));
