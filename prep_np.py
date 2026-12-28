# NPTEL lectures (CC BY 4.0, through warisqr007/GAPS-nptel, only the original recordings): a few sentences per lecturer, so that many different voices are heard.
import sys,io,os,json,hashlib,collections,re,time,numpy as np,pyarrow.parquet as pq,soundfile as sf,soxr
from huggingface_hub import HfFileSystem
part=int(sys.argv[1]); step=int(sys.argv[2]); off=int(sys.argv[3]); name=sys.argv[4]; T0=time.time(); fs=HfFileSystem(); out=open(f"tr/{name}-{part}.i16","wb"); R=[]; at=0; bad=0
for i in list(range(off,732,step))[part::6]:
    for tries in range(3):
        try:
            f=fs.open(f"datasets/warisqr007/GAPS-nptel/data/train-{i:05d}-of-00732.parquet",block_size=8<<20); P=pq.ParquetFile(f,pre_buffer=True); g=(i*7)%P.metadata.num_row_groups; t=P.read_row_group(g,columns=["original_non_native_audio","transcript","speaker_id"]).to_pylist(); break
        except Exception as e: t=[]; bad+=1; time.sleep(2)
    n=collections.Counter()
    for r in t:
        s=(r["transcript"] or "").strip()
        if n[r["speaker_id"]]>=8 or not re.fullmatch(r"[A-Za-z0-9 ,.'’\"“”?!;:()%/-]{14,190}",s): continue
        x,sr=sf.read(io.BytesIO(r["original_non_native_audio"]["bytes"]),dtype="float32",always_2d=True); x=x.mean(1); x=soxr.resample(x,sr,16000) if sr!=16000 else x; d=len(x)/16000
        if not 1.5<d<13 or not 6<len(s)/d<26: continue
        n[r["speaker_id"]]+=1; y=np.clip(x/max(np.abs(x).max(),1.)*32767,-32767,32767).astype("int16"); out.write(y.tobytes()); R.append(dict(at=at,n=len(y),text=s,sp=hashlib.sha1(r["speaker_id"].encode()).hexdigest()[:8],kind="general",ctx="",src="np")); at+=len(y)
out.close(); json.dump(R,open(f"tr/{name}-{part}.json","w")); print(part,len(R),"clips %.1f h"%(at/16000/3600),len(set(r["sp"] for r in R)),"lectures, failed reads",bad,"%.0f s"%(time.time()-T0),flush=True)
