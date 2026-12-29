# A dictation with somebody else talking on the other side of the room (a speaker never used in training): between the doctor's sentences and during them.
import json,random,numpy as np,soundfile as sf,sys; sys.path.insert(0,"."); from data3 import far; from data import Set
import soxr
R=random.Random(11); db=float(sys.argv[1]); out=sys.argv[2]
x,sr=sf.read("slow.wav"); x=x if x.ndim==1 else x[:,0]; x=soxr.resample(x.astype("float32"),sr,16000) if sr!=16000 else x.astype("float32"); print("slow.wav",sr,len(x)/16000,"s")
S=Set(["cv-3"]); old={r["sp"] for n in ("cv-1","cv-2") for r in json.load(open(f"tr/{n}.t.json"))}; q=[r for r in S.R if r["sp"] not in old and r["n"]>16000*3]; y=np.zeros(len(x),"float32"); p=0
while p<len(x): r=R.choice(q); a=S.wav(r); a=a/max(1e-4,np.percentile(np.abs(a),95)); n=min(len(a),len(x)-p); y[p:p+n]+=a[:n]; print("   other person says:",r["text"][:80]); p+=len(a)+int(16000*R.uniform(.2,1))
y=far(R,y); g=np.percentile(np.abs(x[np.abs(x)>.01]),90)*10**(-db/20)/np.percentile(np.abs(y),95); z=x+y*g; z=z/np.abs(z).max()*.7; z48=soxr.resample(z.astype("float32"),16000,48000); sf.write(out,z48,48000,subtype="PCM_16")
