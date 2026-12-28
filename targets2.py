# Prepares the training texts: keeps the way the model writes, and corrects only the words it got wrong.
import sys,json,re,time,numpy as np,torch,torch.nn.functional as F,collections; sys.path.insert(0,"."); from lasr import Lasr; from feats import fbank; from tokz import split,rank
torch.set_num_threads(3); tok=json.load(open("/home/user/pulse-read/model/model.json"))["tokens"]; T0=time.time(); which=sys.argv[1].split(",")
NW={w:str(i) for i,w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split())}; NW.update({w:str(n) for w,n in zip("thirty forty fifty sixty seventy eighty ninety".split(),range(30,100,10))})
UN={"milligram":"mg","milligrams":"mg","mgs":"mg","gram":"g","grams":"g","gm":"g","gms":"g","millilitre":"ml","milliliter":"ml","millilitres":"ml","milliliters":"ml","centimeter":"cm","centimeters":"cm","centimetre":"cm","centimetres":"cm","millimeter":"mm","millimeters":"mm","millimetre":"mm","millimetres":"mm","percent":"%","tab":"tablet","tabs":"tablets","inj":"injection","cap":"capsule","micrograms":"mcg","dr":"doctor"}
def nz(w):
    w=w.lower().replace("’","'"); w=re.sub(r"^[^\w%]+|[^\w%]+$","",w); w=NW.get(w,w); w=UN.get(w,w)
    for a,b in (("anaesth","anesth"),("haem","hem"),("oedema","edema"),("tumour","tumor"),("colour","color"),("diarrhoea","diarrhea"),("oesoph","esoph"),("isation","ization"),("ise$","ize")): w=re.sub(a,b,w)
    return w.replace("-","").replace("'","")
def tidy(t):
    t=t.replace("\n",". ").replace("’","'").replace("‘","'").replace("“",'"').replace("”",'"').replace("–","-").replace("—","-"); t=re.sub(r'[*"•_#|<>=~\\]'," ",t); t=re.sub(r"(\d)\s?(mg|ml|mcg|gm|g|cm|mm|kg|iu)\b",lambda m:m[1]+" "+(m[2].lower() if m[2].lower()!="iu" else "IU"),t,flags=re.I); return re.sub(r"\s+"," ",t).strip()
KN=set(" ".join(open("/home/user/pulse-read/model/words.txt").read().split("\n")[:5]).split())
def low(w): # ordinary words and common drug names are written small, brand names keep their capital letter
    k=re.sub(r"[^A-Za-z]","",w); return w.lower() if k[1:].islower() and k[:1].isupper() and k.lower() in KN else w
def align(lp,ids): # first frame of every word piece
    L=len(ids); S=2*L+1; ex=np.zeros(S,int); ex[1::2]=ids; e=lp[:,ex]; T=len(e); a=np.full(S,-1e30); a[:2]=e[0,:2]; bp=np.zeros((T,S),"int8"); ok=np.zeros(S,bool); ok[3::2]=ex[3::2]!=ex[1:-2:2]; c=np.full((3,S),-1e30)
    for t in range(1,T):
        c[0]=a; c[1,1:]=a[:-1]; c[2,2:]=np.where(ok[2:],a[:-2],-1e30); b=c.argmax(0); bp[t]=b; a=c[b,np.arange(S)]+e[t]
    s=S-1 if a[S-1]>=a[S-2] else S-2; o=[0]*L; z=[0]*L
    for t in range(T-1,-1,-1):
        if s%2: o[s//2]=t; z[s//2]=z[s//2] or t
        s-=int(bp[t,s])
    return o,z
def style(hyp,ref):
    h=hyp.split(); r=[low(w) for w in tidy(ref).split()]; a=[nz(x) for x in h]; b=[nz(x) for x in r]; n,m=len(a),len(b); d=np.zeros((n+1,m+1),int); d[:,0]=range(n+1); d[0]=range(m+1)
    for i in range(1,n+1):
        for j in range(1,m+1): d[i,j]=min(d[i-1,j]+1,d[i,j-1]+1,d[i-1,j-1]+(a[i-1]!=b[j-1]))
    e=d[n,m]; o=[]; i,j=n,m
    if e>max(2,.6*m): o=r
    else:
        while i or j:
            if i and j and d[i,j]==d[i-1,j-1]+(a[i-1]!=b[j-1]): o.append(h[i-1] if a[i-1]==b[j-1] and a[i-1] else r[j-1]); i-=1; j-=1
            elif j and d[i,j]==d[i,j-1]+1: o.append(r[j-1]); j-=1
            else: i-=1
        o=o[::-1]
    t=" ".join(o)
    if t and hyp[:1].isupper(): t=t[0].upper()+t[1:]
    if hyp.endswith(".") and t and t[-1] not in ".?!,": t+="."
    return t,e,m
def encode(t):
    ids=[]
    for w in t.split():
        w="".join(c for c in w if c in rank or c in "▁") ; s=split("▁"+w,1.3,2,1) if w else None
        if s: ids+=[rank[x] for x in s]
    return ids
def text(b):
    s="";p=-1
    for v in b:
        if v!=p and v>3: s+=tok[v]
        p=v
    return s.replace("▁"," ").strip()
if __name__=="__main__":
    M=Lasr("../models/medasr-fp32/model.onnx").eval()
    import os
    if os.environ.get("CK"): M.load_state_dict(torch.load(os.environ["CK"])); tot=collections.Counter()
    for name in which:
        J=json.load(open(f"tr/{name}.json")); X=np.memmap(f"tr/{name}.i16","int16","r"); order=sorted(range(len(J)),key=lambda i:J[i]["n"]); B=[];cur=[]
        for i in order:
            if cur and J[i]["n"]*(len(cur)+1)>16000*260: B.append(cur); cur=[]
            cur.append(i)
        B.append(cur)
        for b in B:
            n=max(J[i]["n"] for i in b); x=np.zeros((len(b),n),"float32")
            for k,i in enumerate(b): r=J[i]; x[k,:r["n"]]=X[r["at"]:r["at"]+r["n"]]/32768.
            with torch.no_grad(),torch.autocast("cpu",dtype=torch.bfloat16):
                f=fbank(torch.from_numpy(x)); L=torch.tensor([M.out_len(1+(J[i]["n"]-400)//160) for i in b]); y=M(f,L).float()
            lp=F.log_softmax(y,-1)
            for k,i in enumerate(b):
                r=J[i]; h=text(lp[k,:L[k]].argmax(-1).tolist()); r["hyp"]=h
                if r["src"]=="syn": t=r["text"]; e=m=0
                else: t,e,m=style(h,r["text"])
                ids=encode(t); r["t"]=t; r["ids"]=ids; r["err"]=[int(e),int(m)]
                r["loss"]=float(F.ctc_loss(lp[k,:L[k]][:,None],torch.tensor([ids+[2]]),L[k:k+1],torch.tensor([len(ids)+1]),reduction="sum",zero_infinity=False))/max(1,len(ids)) if ids and len(ids)+1<L[k] else 99.
                if ids and len(ids)+1<L[k]: q=align(lp[k,:L[k]].numpy(),ids+[2]); r["on"],r["off"]=q[0][:-1],q[1][:-1]
                for v in lp[k,:L[k]].argmax(-1).tolist():
                    if v<4: tot[v]+=1
        json.dump(J,open(f"tr/{name}.t.json","w")); q=np.array([r["loss"] for r in J]); print(name,len(J),"loss per piece: middle %.2f, 90%% %.2f, 97%% %.2f, over 4: %d"%(np.median(q),np.percentile(q,90),np.percentile(q,97),(q>4).sum()),"| words wrong %.1f%%"%(100*sum(r["err"][0] for r in J)/max(1,sum(r["err"][1] for r in J))),"%.0f s"%(time.time()-T0),"silent pieces",dict(tot),flush=True)
