// The whole reading step of the app on saved sounds. node fullreal.mjs <folder in ev/> <part> <parts> <name> [first] [last] [options as json]   writes ev/<name>-full-<part>.json
import fs from 'fs';import {app,load} from './app.mjs';const [,,dir,part,N,name,first='0',last='1e9',opt='{}']=process.argv,o={},O=JSON.parse(opt);
if(fs.existsSync(`ev/${dir}.json`)){JSON.parse(fs.readFileSync(`ev/${dir}.json`)).forEach((r,i)=>{if(i<+first||i>=+last||i%+N!==+part)return;const q=app(load(`ev/${dir}/${i}.bin`),O);o[i]={ref:r,text:q.text,guess:q.guess}})}
else fs.readdirSync('ev/'+dir).filter(f=>f.endsWith('.bin')).sort().forEach((f,i)=>{if(i%+N!==+part)return;const q=app(load(`ev/${dir}/${f}`),O);o[f.slice(0,-4)]={text:q.text,guess:q.guess}});
fs.writeFileSync(`ev/${name}-full-${part}.json`,JSON.stringify(o));
