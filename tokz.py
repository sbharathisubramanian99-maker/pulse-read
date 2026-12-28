import json,collections,re,glob,numpy as np
tok=json.load(open("/home/user/pulse-read/model/model.json"))["tokens"]
import math
rank={t:i for i,t in enumerate(tok) if i>3}
def split(word,a=1.0,c=3.0,b=2.0):
    n=len(word); best=[1e9]*(n+1); best[0]=0; back=[None]*(n+1)
    for i in range(n):
        if best[i]>=1e9: continue
        for j in range(i+1,min(n,i+13)+1):
            r=rank.get(word[i:j])
            if r is None: continue
            v=best[i]+a*math.log(r+b)+c
            if v<best[j]-1e-12: best[j]=v; back[j]=i
    if best[n]>=1e9: return None
    s=[]; j=n
    while j: s.append(word[back[j]:j]); j=back[j]
    return s[::-1]
if __name__=="__main__":
    seen=collections.defaultdict(collections.Counter)
    for f in glob.glob("lg2/*/*.bin")[:900]+glob.glob("pr/*.bin")[:640]:
        x=np.fromfile(f,"float32").reshape(-1,512); b=x.argmax(1); p=-1; w=[]
        for v in b:
            if v!=p and v>3:
                if tok[v].startswith("▁") and w: seen["".join(w)][tuple(w)]+=1; w=[]
                w.append(tok[v])
            p=v
        if w: seen["".join(w)][tuple(w)]+=1
    def score(*q):
        n=s=0
        for w,c in seen.items():
            z=split(w,*q); 
            for k,v in c.items(): n+=v; s+=v*(z is not None and tuple(z)==k)
        return s/n
    R=sorted(((score(a,c,b),a,c,b) for a in (.6,.8,1,1.3) for c in (.5,1,1.5,2,3,4) for b in (1,8,20)),reverse=True); print([tuple(round(x,3) for x in r) for r in R[:6]])
    q=R[0][1:]; d=collections.Counter()
    for w,c in seen.items():
        for k,v in c.items():
            if tuple(split(w,*q))!=k: d[(w," ".join(k)," ".join(split(w,*q)))]+=v
    print(d.most_common(16))
