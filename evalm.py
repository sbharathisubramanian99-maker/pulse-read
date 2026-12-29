# Tests a model on speakers and lines it never learned from.  evalm.py <checkpoint or orig> <share of the new weights> <sets> [name to save app files]
import sys,json,re,os,glob,time,collections,random,numpy as np,torch,torch.nn.functional as F; sys.path.insert(0,".")
from lasr import Lasr; from feats import fbank; from data import eka,cuts,noise,Set,key; src=open("targets.py").read(); exec(src[src.index("NW={"):src.index("KN=set")])
torch.set_num_threads(int(os.environ.get("TH","4"))); ck,al,which=sys.argv[1],float(sys.argv[2]),sys.argv[3].split(","); save=sys.argv[4] if len(sys.argv)>4 else None; T0=time.time()
ORT=None
if ck.endswith(".onnx"): # the finished file, exactly as the phone runs it
    import onnxruntime as o; so=o.SessionOptions(); so.intra_op_num_threads=torch.get_num_threads(); ORT=o.InferenceSession(ck,so)
else: M=Lasr("../models/medasr-fp32/model.onnx").eval()
if ck!="orig" and not ORT:
    a=torch.load(ck,mmap=True); b=M.state_dict(); M.load_state_dict({k:(b[k]*(1-al)+a[k]*al if b[k].is_floating_point() else b[k]) for k in b})
tok=Set.tok
def text(b):
    s="";p=-1
    for v in b:
        if v!=p and v>3: s+=tok[v]
        p=v
    return s.replace("▁"," ").strip()
def run(W,keep=None): # list of sounds -> texts
    if ORT:
        q=[]
        for i,w in enumerate(W):
            f=fbank(torch.from_numpy(np.pad(w,(0,max(0,4000-len(w)))).astype("float32")[None])).numpy(); y=torch.from_numpy(ORT.run(None,{"x":f,"mask":np.ones(f.shape[:2],"int64")})[0][0]); q.append(text(y.argmax(-1).tolist()))
            if keep: F.log_softmax(y,-1).numpy().astype("float32").tofile(keep[i])
        return q
    o=[None]*len(W); order=sorted(range(len(W)),key=lambda i:len(W[i])); B=[];cur=[]
    for i in order:
        if cur and len(W[i])*(len(cur)+1)>16000*240: B.append(cur); cur=[]
        cur.append(i)
    if cur: B.append(cur)
    for b in B:
        n=max(max(len(W[i]) for i in b),4000); x=np.zeros((len(b),n),"float32")
        for k,i in enumerate(b): x[k,:len(W[i])]=W[i]
        L=torch.tensor([Lasr.out_len(1+(max(len(W[i]),4000)-400)//160) for i in b])
        with torch.no_grad(),torch.autocast("cpu",dtype=torch.bfloat16): y=M(fbank(torch.from_numpy(x)),L).float()
        for k,i in enumerate(b):
            o[i]=text(y[k,:L[k]].argmax(-1).tolist())
            if keep: F.log_softmax(y[k,:L[k]],-1).numpy().astype("float32").tofile(keep[i])
    return o
def words(t): t=re.sub(r"\{([^}]*)\}",lambda m:" _"+m[1].replace(" ","")+" ",t); t=re.sub(r"(\d)\s?[x×]\s?(\d)",r"\1x\2",t); return [w for w in (nz(x) for x in re.split(r"[\s/,;:]+|\.(?!\d)",t)) if w]
def errs(h,r):
    a,b=words(h),words(r); n,m=len(a),len(b); d=np.zeros((n+1,m+1),int); d[:,0]=range(n+1); d[0]=range(m+1)
    for i in range(1,n+1):
        for j in range(1,m+1): d[i,j]=min(d[i-1,j]+1,d[i,j-1]+1,d[i-1,j-1]+(a[i-1]!=b[j-1]))
    hit=[];i,j=n,m
    while i or j:
        if i and j and d[i,j]==d[i-1,j-1]+(a[i-1]!=b[j-1]): hit.append((b[j-1],a[i-1]==b[j-1],a[i-1])); i-=1;j-=1
        elif j and d[i,j]==d[i,j-1]+1: hit.append((b[j-1],False,"")); j-=1
        else: i-=1
    return d[n,m],m,hit
LV=[set(l.split()) for l in open("/home/user/pulse-read/model/words.txt").read().split("\n")]; plain=LV[1]|LV[3]|set("tablet tablets injection syrup capsule cream mg ml mcg g cm mm doctor".split()); drugs=LV[4]|LV[5]
used=json.load(open("tr/seen.json")) if os.path.exists("tr/seen.json") else []; used=set(used)
def score(name,H,Rf):
    e=n=0; mw=mh=0; dn=dh=0; un=uh=0; swap=0; full=0
    for h,r in zip(H,Rf):
        a,b,hit=errs(h,r); e+=a; n+=b; full+=a==0; ref=set(words(r))
        for w,ok,g in hit:
            if w[0]=="_" or w in plain or re.search(r"\d",w) or len(w)<4: continue
            mw+=1; mh+=ok
            if w not in used: un+=1; uh+=ok
            if w in drugs: dn+=1; dh+=ok
        swap+=len({w for w in words(h) if w in drugs and w not in ref and len(w)>3})
    print("%-22s %4d clips  words wrong %5.1f%%  fully right %4.0f%%  medical words right %4.0f%% of %d (new ones %3.0f%% of %d)  listed drugs %3.0f%% of %d  wrong real drug %d   [%.0f s]"%(name,len(H),100*e/max(1,n),100*full/len(H),100*mh/max(1,mw),mw,100*uh/max(1,un),un,100*dh/max(1,dn),dn,swap,time.time()-T0),flush=True)
out={}
if any(w[:2] in("te","tu") for w in which): E,tr,tu,te=eka()
if not used and "te" in which: json.dump(sorted({w for r in tr for w in words(r["text"])}),open("tr/seen.json","w"))
for w in which:
    R=random.Random(5)
    if w[:2] in("te","tu"):
        q=[r for r in (te if w[:2]=="te" else tu) if r["err"][0]<=max(3,.8*r["err"][1])]; W=[E.wav(r) for r in q]; W=[x/max(1e-4,np.abs(x).max())*.4 for x in W]; W=[np.pad(x,2400) for x in W]
        if w.endswith("noise"): W=[(lambda y:x+y*(np.sqrt((x**2).mean())/(np.sqrt((y**2).mean())+1e-6)*10**(-10/20)))(noise(R,len(x),E)) for x in W]
        if "talk" in w: # one or two other people talking in the same room, by speakers that were never used in training
            from data3 import far; db=float(w.split("talk")[1] or 10); CV=Set(["cv-3"]); old={r["sp"] for n in ("cv-1","cv-2") for r in json.load(open(f"tr/{n}.t.json"))}; o=[r for r in CV.R if r["sp"] not in old and r["n"]>16000*2]; Q=[]
            for x in W:
                x=np.pad(x,(int(16000*.8),int(16000*.8))); y=np.zeros(len(x),"float32")
                for _ in range(R.choice([1,1,2])): a=CV.wav(R.choice(o)); a=np.tile(a,len(x)//len(a)+2)[R.randrange(len(a)):][:len(x)]; y+=a/max(1e-4,np.sqrt((a**2).mean()))
                y=far(R,y); s=np.sqrt((x**2).mean()*len(x)/max(1,len(x)-25600-4800)); Q.append((x+y*(s/(np.sqrt((y**2).mean())+1e-6)*10**(-db/20))).astype("float32"))
            W=Q
        if w.endswith("cut"): # every quiet place becomes a pause, each part is read alone
            P=[];own=[]
            for i,r in enumerate(q):
                x=E.wav(r); x=x/max(1e-4,np.abs(x).max())*.4; c=[0]+[p for _,p in (cuts(E,r,x) if "on" in r else [])]+[len(x)]; k=[c[0]]
                for p in c[1:-1]:
                    if p-k[-1]>16000*.9 and len(x)-p>16000*.7: k.append(p)
                k.append(len(x))
                for a,b in zip(k,k[1:]): P.append(np.pad(x[a:b],2400)); own.append(i)
            Hp=run(P); H=["" for _ in q]
            for i,h in zip(own,Hp): H[i]+=" "+h
            print("   parts:",len(P)); 
        else: H=run(W)
        s=[i for i,r in enumerate(q) if r["n"]>16000*6]; t=[i for i,r in enumerate(q) if r["n"]<=16000*6]; ref=[r["text"] for r in q]
        score(w+" sentences",[H[i] for i in s],[ref[i] for i in s]); score(w+" short terms",[H[i] for i in t],[ref[i] for i in t]); out[w]=[[a,b] for a,b in zip(ref,H)]
    elif w=="quiet": # rooms without speech
        from data import hum; W=[]
        for _ in range(80): x=hum(R,int(16000*R.uniform(.6,4))); W.append((x/(np.abs(x).max()+1e-6)*10**(-R.uniform(8,45)/20)).astype("float32"))
        H=run(W); print("rooms without speech: wrote something in %d of %d"%(sum(bool(h.strip(" .")) for h in H),len(H)),[h for h in H if h.strip(" .")][:8]); out[w]=H
    elif w=="held": # words kept out of the practice, and words of the second round, read by voices that were never used
        J=json.load(open("held-list.json")); H=run([np.fromfile(f"held/{i}.f32","float32") for i in range(len(J))]); out[w]=[[j["g"],j["say"],h] for j,h in zip(J,H)]
        for g in ("never","practised"):
            for alone in (True,False):
                q=[(j,h) for j,h in zip(J,H) if j["g"]==g and (j["say"]==j["w"])==alone]; n=sum(nz(j["w"]) in words(h) for j,h in q); print("words %-9s %-11s %3d of %d right (%.0f%%)"%(g,"alone" if alone else "in a phrase",n,len(q),100*n/len(q)),flush=True)
    elif w=="cv":
        S=Set(["cv-3"]); old={r["sp"] for n in ("cv-1","cv-2") for r in json.load(open(f"tr/{n}.t.json"))}; q=[r for r in S.R if r["sp"] not in old and r["n"]>16000*2]; R.shuffle(q); q=q[:320]; H=run([np.pad(S.wav(r),2400) for r in q]); score("general English",H,[r["text"] for r in q]); out[w]=[[r["text"],h] for r,h in zip(q,H)]
    else: # lines of the computer voices
        fs=sorted(glob.glob(f"ev/{w}-*.f32")); W=[np.fromfile(f,"float32") for f in fs]; keep=None
        if save: os.makedirs(f"ev/{save}",exist_ok=True); keep=[f"ev/{save}/{os.path.basename(f)[:-4]}.bin" for f in fs]
        H=run(W,keep); 
        if w=="kl": L=json.load(open("klines.json")); score("new op note lines",H,[L[int(f[:-4].split("-")[-1])][1] for f in fs]); out[w]=[[L[int(f[:-4].split("-")[-1])][1],h] for f,h in zip(fs,H)]
        else: out[w]=[[os.path.basename(f)[:-4],h] for f,h in zip(fs,H)]; print(w,len(fs),"read [%.0f s]"%(time.time()-T0))
json.dump(out,open(f"ev/out-{save or os.path.basename(ck)[:-3]+'-'+sys.argv[2]}-{'_'.join(which)}.json","w"))
