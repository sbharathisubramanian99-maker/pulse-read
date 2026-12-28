# Common Voice (CC0) recordings of speakers from India and South Asia: a few per speaker, so that many different voices are heard.
import sys,io,os,json,hashlib,collections,re,numpy as np,pyarrow.parquet as pq,soundfile as sf,soxr,time
from huggingface_hub import hf_hub_download
part=int(sys.argv[1]); T0=time.time(); os.makedirs("tr",exist_ok=True); out=open(f"tr/cv-{part}.i16","wb"); R=[]; at=0
for i in range(34)[part::4]:
    f=hf_hub_download("WillHeld/india_accent_cv",f"data/train-{i:05d}-of-00034.parquet",repo_type="dataset",local_dir="../data/cvin"); P=pq.ParquetFile(f); n=collections.Counter()
    m=pq.read_table(f,columns=["client_id","sentence","up_votes","down_votes"]).to_pylist(); keep=set()
    for k,r in enumerate(m):
        s=r["sentence"] or ""
        if n[r["client_id"]]>=14 or (r["down_votes"] or 0)>=(r["up_votes"] or 0) or not re.fullmatch(r"[A-Za-z0-9 ,.'’\"“”?!;:()-]{12,130}",s): continue
        n[r["client_id"]]+=1; keep.add(k)
    k=0
    for b in P.iter_batches(batch_size=64,columns=["audio"]):
        c=b.column("audio")
        for j in range(b.num_rows):
            if k in keep:
                x,sr=sf.read(io.BytesIO(c[j].as_py()["bytes"]),dtype="float32",always_2d=True); x=x.mean(1); x=soxr.resample(x,sr,16000) if sr!=16000 else x
                q=len(x)//480
                if q>30:
                    e=np.sqrt((x[:q*480].reshape(q,480)**2).mean(1)); th=max(np.percentile(e,10)*2.5,e.max()*0.02); on=np.where(e>th)[0]; x=x[max(0,(on[0]-8)*480):min(len(x),(on[-1]+9)*480)]
                    if 1<len(x)/16000<12: y=np.clip(x/max(np.abs(x).max(),1.)*32767,-32767,32767).astype("int16"); out.write(y.tobytes()); R.append(dict(at=at,n=len(y),text=m[k]["sentence"],sp=hashlib.sha1(m[k]["client_id"].encode()).hexdigest()[:8],kind="general",ctx="",src="cv")); at+=len(y)
            k+=1
    os.remove(f)
out.close(); json.dump(R,open(f"tr/cv-{part}.json","w")); print(part,len(R),"clips %.1f h"%(at/16000/3600),len(set(r["sp"] for r in R)),"speakers %.0f s"%(time.time()-T0),flush=True)
