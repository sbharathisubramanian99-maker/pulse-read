# Does a noise filter in front of the speech model help?  dn.py <kind: fan|talk|beep> <dB below the voice>
import sys,json,random,os; sys.path.insert(0,"."); kind,dB=sys.argv[1],float(sys.argv[2])
import numpy as np; src=open("evalm.py").read(); sys.argv=["evalm.py","ck/c-3000.pt","1","none"]; exec(src[:src.index("out={}")])
from data import eka; import sherpa_onnx as s
D=s.OfflineSpeechDenoiser(s.OfflineSpeechDenoiserConfig(model=s.OfflineSpeechDenoiserModelConfig(gtcrn=s.OfflineSpeechDenoiserGtcrnModelConfig(model="../models/gtcrn/gtcrn_simple.onnx"),num_threads=1)))
E,tr,tu,te=eka(); q=[r for r in tu if r["err"][0]<=max(3,.8*r["err"][1])][::2]; X=[];Y=[]
def back(R,n):
    g=np.random.default_rng(R.randrange(1<<30))
    if kind=="fan": f=np.fft.rfftfreq(n,1/16000); return np.fft.irfft((g.normal(size=len(f))+1j*g.normal(size=len(f)))/np.maximum(f,40)**R.uniform(0,1.1),n)
    if kind=="beep": t=np.arange(n)/16000; T=R.uniform(.6,1.1); return np.sin(2*np.pi*R.uniform(600,1600)*t)*((t%T)<R.uniform(.06,.14))+.15*g.normal(size=n)
    x=np.zeros(n)
    for _ in range(2): r=R.choice(E.R); a=E.wav(r); p=R.randrange(max(1,n)); x+=np.tile(a,n//len(a)+2)[p%len(a):][:n]/max(1e-4,np.sqrt((a**2).mean()))
    return x
for i,r in enumerate(q):
    R=random.Random(1000+i); x=E.wav(r); x=np.pad(x/max(1e-4,np.abs(x).max())*.4,2400); y=back(R,len(x)); x=(x+y*(np.sqrt((x**2).mean())/(np.sqrt((y**2).mean())+1e-9)*10**(-dB/20))).astype("float32"); X.append(x)
    z=np.array(D.run(x,16000).samples,"float32"); Y.append(np.pad(z,(0,max(0,len(x)-len(z))))[:len(x)])
ref=[r["text"] for r in q]
for name,W in (("as it is",X),("filtered",Y),("half filtered",[.5*a+.5*b for a,b in zip(X,Y)])): score(f"{kind} {dB:.0f} dB {name}",run(W),ref)
