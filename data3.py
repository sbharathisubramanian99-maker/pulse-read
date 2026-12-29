# Loads the recordings, keeps test speakers apart, and makes training batches with noise, echo, speed changes and cutting.
import json,re,collections,random,numpy as np,torch,soxr; from feats import fbank
key=lambda t:re.sub(r"[^a-z0-9]","",t.lower())
TEST={14,17,20,23,26,29,32,35,38,41,44,47,6,7,49}; TUNE={15,27,36,45,8,50}
class Set:
    def __init__(s,names):
        s.R=[]; s.X={}
        for n in names:
            s.X[n]=np.memmap(f"tr/{n}.i16","int16","r")
            for r in json.load(open(f"tr/{n}.t.json")): r["f"]=n; s.R.append(r)
    def wav(s,r,a=0,b=None): b=r["n"] if b is None else b; return s.X[r["f"]][r["at"]+a:r["at"]+b].astype("float32")/32768
def eka():
    S=Set([f"eka-{k}" for k in range(4)]); n=collections.Counter(r["sp"] for r in S.R); rank={v:i for i,(v,_) in enumerate(sorted(n.items(),key=lambda x:(-x[1],x[0])))}
    for r in S.R: r["rank"]=rank[r["sp"]]
    te=[r for r in S.R if r["rank"] in TEST]; tu=[r for r in S.R if r["rank"] in TUNE]; seen={key(r["text"]) for r in te+tu}
    tr=[r for r in S.R if r["rank"] not in TEST|TUNE and key(r["text"]) not in seen]; return S,tr,tu,te
def good(r): e,m=r["err"]; return not(r["text"].isupper() and m>2) and r["ids"] and "on" in r and r["loss"]<(7 if m<=4 else 3.5) and e<=max(2,.75*m)
def level(x): # loudness of each 10 ms
    n=len(x)//160; return np.sqrt((x[:n*160].reshape(n,160)**2).mean(1)+1e-9)
def cuts(S,r,x): # places between two words where the speaker is quiet
    if "cut" in r: return r["cut"]
    ids=r["ids"]; v=level(x); hi=np.percentile(v,90); w=[i for i,k in enumerate(ids) if S.tok[k].startswith("▁")]; o=[]
    for a in w[1:]:
        p,q=r["off"][a-1]*4+6,r["on"][a]*4+4
        if q-p<2 or q>len(v): continue
        z=np.convolve(v[p:q],np.ones(3)/3,"same"); k=int(z.argmin())
        if z[k]<.09*hi: o.append((a,(p+k)*160))
    r["cut"]=o; return o
Set.tok=json.load(open("/home/user/pulse-read/model/model.json"))["tokens"]
def hum(R,n): # noise without voices
    while True:
        s=R.getstate(); k=R.random(); R.setstate(s)
        if k<.27 or k>=.85: return noise(R,n,None)
        R.random()
def noise(R,n,S):
    k=R.random(); g=np.random.default_rng(R.randrange(1<<30))
    if k<.27: # smooth background: fan, air conditioner, suction
        f=np.fft.rfftfreq(n,1/16000); q=(g.normal(size=len(f))+1j*g.normal(size=len(f)))/np.maximum(f,40)**R.uniform(0,1.1); return np.fft.irfft(q,n).astype("float32")
    if k<.85: # other people talking, mostly far from the phone: with echo, muffled, and not all the time
        x=np.zeros(n,"float32")
        for _ in range(R.choice([1,1,1,2,2,3,5,8])):
            r=R.choice(S.R); a=S.wav(r); p=R.randrange(max(1,n)); y=np.tile(a,n//len(a)+2)[p%len(a):][:n]; y=y*R.uniform(.4,1)/max(1e-4,np.sqrt((a**2).mean()))
            if n>16000 and R.random()<.45: # speaks only for a part of the time
                w=int(n*R.uniform(.3,.8)); b=R.randrange(n-w+1); e=np.zeros(n,"float32"); e[b:b+w]=1; y=y*e
            x+=y
        return far(R,x) if R.random()<.8 else x
    t=np.arange(n)/16000; T=R.uniform(.6,1.1); x=np.sin(2*np.pi*R.uniform(600,1600)*t)*((t%T)<R.uniform(.06,.14)); return (x+.15*g.normal(size=n)).astype("float32") # monitor beeps
def far(R,x): # a voice from the other side of the room
    x=echo(R,x,(.45,1.5)); f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/16000); c=R.uniform(2200,7000); return np.fft.irfft(f/(1+(q/c)**4)**.5,len(x)).astype("float32")
def echo(R,x,size=(.15,.7)):
    n=int(16000*R.uniform(.1,.45)); g=np.random.default_rng(R.randrange(1<<30)); h=g.normal(size=n)*np.exp(-6.9*np.arange(n)/n); h*=R.uniform(*size)/np.sqrt((h**2).sum()); h[0]=1; m=len(x)+n; k=1<<(m-1).bit_length(); return np.fft.irfft(np.fft.rfft(x,k)*np.fft.rfft(h,k),k)[:len(x)].astype("float32")
def change(R,x,N): # what a real phone in a real room does to the sound
    if R.random()<.5: x=soxr.resample(x,16000,16000*R.uniform(.87,1.16),quality="LQ")
    if R.random()<.35: x=echo(R,x)
    s=np.sqrt((x**2).mean())+1e-6
    if R.random()<.68: y=noise(R,len(x),N); x=x+y*(s/(np.sqrt((y**2).mean())+1e-6)*10**(-R.uniform(3.5,28)/20))
    if R.random()<.12: q=R.choice([8000,11025,12000]); x=soxr.resample(soxr.resample(x,16000,q,quality="LQ"),q,16000,quality="LQ")
    p=max(1e-4,np.abs(x).max()); return x/p*10**(-R.uniform(.3,22)/20)+np.random.default_rng(R.randrange(1<<30)).normal(0,10**(-R.uniform(60,85)/20),len(x)).astype("float32")
def piece(R,S,r): # sometimes only a part of the sentence, as when the doctor pauses
    x=S.wav(r); ids=r["ids"]
    if len(ids)>5 and R.random()<.5:
        c=cuts(S,r,x)
        if c:
            p=[(0,0)]+c+[(len(ids),r["n"])]; i=R.randrange(len(p)-1); j=R.randrange(i+1,len(p)); return x[p[i][1]:p[j][1]],ids[p[i][0]:p[j][0]]
    return x,ids
def mask(R,f): # hide small parts, so that the model listens to everything
    T=f.shape[0]; m=f.mean()
    for _ in range(2):
        w=R.randrange(0,18); a=R.randrange(0,128-w); f[:,a:a+w]=m
    for _ in range(max(1,T//300)):
        w=R.randrange(0,14); a=R.randrange(0,max(1,T-w)); f[a:a+w]=m
    return f
EDGES=[128,192,256,320,400,480,576,704,832,960,1120,1312,1536,1792,2112,2560,3072] # a few fixed lengths: the computer prepares its calculations once for each
def unit(R,g,N): # one input: a recording, part of one, or a few short ones after each other
    if R.random()<.03: # a room without speech, or only far voices: nothing must be written
        x=hum(R,int(16000*R.uniform(.6,4)))
        if R.random()<.4: r=R.choice(N.R); a=N.wav(r)[:16000*5]; x=far(R,a/max(1e-4,np.abs(a).max())); return fbank(torch.from_numpy((x/(np.abs(x).max()+1e-6)*10**(-R.uniform(30,46)/20)+np.random.default_rng(R.randrange(1<<30)).normal(0,2e-4,len(x))).astype("float32")[None]))[0],[]
        p=np.abs(x).max()+1e-6; return fbank(torch.from_numpy((x/p*10**(-R.uniform(8,45)/20)).astype("float32")[None]))[0],[]
    X=[];Y=[]; z=lambda: np.zeros(int(16000*(R.uniform(.02,.3) if R.random()<.8 else R.uniform(.4,1.8))),"float32") # sometimes only the background is heard for a moment
    for S,r in g:
        x,ids=piece(R,S,r)
        if X: X.append(np.zeros(int(16000*(R.uniform(.05,.7) if R.random()<.8 else R.uniform(.7,1.8))),"float32"))
        X.append(x/max(np.abs(x).max(),1e-4)*.5); Y+=ids
    x=change(R,np.concatenate([z()]+X+[z()]),N)
    if len(x)<4000: x=np.pad(x,(0,4000-len(x)))
    return mask(R,fbank(torch.from_numpy(x[None].astype("float32")))[0]),Y
def batches(R,items,N,sec=130): # groups inputs of nearly the same length
    L=list(items); R.shuffle(L); H={}; i=0
    while i<len(L):
        g=[L[i]]; i+=1
        while i<len(L) and R.random()<.33 and sum(q[1]["n"] for q in g)<16000*8 and L[i][1]["n"]<16000*8: g.append(L[i]); i+=1
        f,y=unit(R,g,N); e=next((e for e in EDGES if e>=len(f)),None)
        if e is None or len(y)+1>=(len(f)-13)//4*.9: continue
        q=H.setdefault(e,[]); q.append((f,y+[2]))
        if len(q)==max(2,int(sec*100/e)):
            x=torch.zeros(len(q),e,128); n=torch.tensor([len(f) for f,_ in q])
            for k,(f,_) in enumerate(q): x[k,:len(f)]=f
            H[e]=[]; yield x,n,[y for _,y in q]
