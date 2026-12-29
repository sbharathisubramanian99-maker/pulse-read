# Port sizes and other everyday numbers of op notes by the test voices (never used in training): said as one phrase, and with another person talking.
import sys,json,os,random; part=int(sys.argv[1]); sys.argv[1:]=["none"]
src=open("evgen.py").read(); exec(src[:src.index("J=[]")].replace("part=int(sys.argv[1]); ","",1).replace('sys.argv[1:]=["none"]; ',"",1))
import numpy as np
sys.path.insert(0,"."); from data3 import far; from data import Set
P=json.load(open("ports.json")); os.makedirs("ev/port",exist_ok=True); CV=Set(["cv-3"]); old={r["sp"] for n in ("cv-1","cv-2") for r in json.load(open(f"tr/{n}.t.json"))}; o=[r for r in CV.R if r["sp"] not in old and r["n"]>16000*2]
for i,(want,say) in enumerate(P):
    if i%4!=part: continue
    for sid in (31,32,33,34):
        x=gen(say,sid,1.0+.08*(i%3)); w=np.flatnonzero(np.abs(x)>.01); x=x[max(0,w[0]-2400):w[-1]+2400]; x=np.pad(x/np.abs(x).max()*.4,(3200,3200)); R=random.Random(i*10+sid)
        (x+np.random.default_rng(i).normal(0,.0015,len(x))).astype("float32").tofile(f"ev/port/{i}-{sid}-q.f32")
        x=np.pad(x,(8000,8000)); a=CV.wav(R.choice(o)); a=np.tile(a,len(x)//len(a)+2)[R.randrange(len(a)):][:len(x)]; y=far(R,a); s=np.sqrt((x**2).mean()*len(x)/max(1,len(x)-22400)); (x+y*(s/(np.sqrt((y**2).mean())+1e-6)*10**(-12/20))).astype("float32").tofile(f"ev/port/{i}-{sid}-t.f32")
print("part",part,"done %.0f s"%(time.time()-T0),flush=True)
