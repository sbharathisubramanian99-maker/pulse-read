// The noise message with the app's own code: how often does it appear?
import fs from 'fs';import {Splitter,levels} from '/home/user/pulse-read/js/audio.js';
const N=JSON.parse(fs.readFileSync('nz/list.json')).length,rd=f=>{const b=fs.readFileSync(f);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))},out=[];
for(const k of ['clean','20','15','10','5']){let hit=0,tip=0;for(let i=0;i<N;i++){const x=rd(`nz/${i}-${k}.f32`),s=new Splitter(16000);let c=0,h=0;const P=[];for(let a=0;a+1365<=x.length;a+=1365){P.push(...s.push(x.subarray(a,a+1365)));c=s.noisy?c+1:0;if(c===24)h=1}const e=s.end();if(e)P.push(e);hit+=h;const L=P.map(p=>levels(p));tip+=Math.max(...L.map(l=>l.voice))-Math.min(...L.map(l=>l.noise))<15}out.push(`${k}: message ${hit}, tip at the end ${tip} of ${N}`)}
console.log(out.join('\n'));
