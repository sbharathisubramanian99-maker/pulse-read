# Unpacks the recordings once: 16 kHz, silence at the ends removed as the app does it. Speakers are kept only as numbers.
import sys,io,glob,json,hashlib,numpy as np,pyarrow.parquet as pq,soundfile as sf,subprocess,os
part=int(sys.argv[1]); os.makedirs("tr",exist_ok=True); out=open(f"tr/eka-{part}.i16","wb"); R=[]; at=0; bad=0
for f in sorted(glob.glob("../data/eka/en/*.parquet"))[part::4]:
    P=pq.ParquetFile(f); i=0
    for b in P.iter_batches(batch_size=32,columns=["audio","text","speaker","type_concept","recording_context","medical_entities"]):
        for r in b.to_pylist():
            v=r["audio"]; v=v["bytes"] if isinstance(v,dict) else v
            try: x,sr=sf.read(io.BytesIO(v),dtype="float32",always_2d=True); x=x.mean(1)
            except Exception:
                p=subprocess.run(["ffmpeg","-loglevel","quiet","-i","pipe:0","-ac","1","-ar","16000","-f","f32le","pipe:1"],input=v,capture_output=True); x=np.frombuffer(p.stdout,"float32"); sr=16000
            if sr!=16000 and len(x):
                from math import gcd
                p=subprocess.run(["ffmpeg","-loglevel","quiet","-f","f32le","-ar",str(sr),"-ac","1","-i","pipe:0","-ar","16000","-f","f32le","pipe:1"],input=x.tobytes(),capture_output=True); x=np.frombuffer(p.stdout,"float32")
            if len(x)<4000: bad+=1; i+=1; continue
            n=len(x)//480; e=np.sqrt((x[:n*480].reshape(n,480)**2).mean(1)); th=max(np.percentile(e,10)*2.5,e.max()*0.02); on=np.where(e>th)[0]
            a=max(0,(on[0]-8)*480) if len(on) else 0; z=min(len(x),(on[-1]+9)*480) if len(on) else len(x); x=x[a:z]; pk=np.abs(x).max()+1e-6; y=np.clip(x/max(pk,1.)*32767,-32767,32767).astype("int16"); out.write(y.tobytes())
            R.append(dict(at=at,n=len(y),text=r["text"],sp=hashlib.sha1(str(r["speaker"]).encode()).hexdigest()[:8],kind=r["type_concept"],ctx=r["recording_context"],src="eka")); at+=len(y); i+=1
out.close(); json.dump(R,open(f"tr/eka-{part}.json","w")); print(part,len(R),"recordings %.2f h"%(at/16000/3600),"unreadable",bad)
