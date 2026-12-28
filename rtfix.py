# The exam texts have lost every "rt": "aery" for "artery". Puts it back where that makes an unknown word a real one.
import re,json
K={w.lower() for l in open("/home/user/pulse-read/model/words.txt") for w in l.split()}|{w for w,n in json.load(open("lm/df.json")).items() if n>=6}
ODD={"pa":"part","po":"port","hea":"heart","sho":"short","sta":"start","aery":"artery","ceain":"certain","suppo":"support","repo":"report","impoant":"important","moality":"mortality"}
memo={}
def one(w):
    k=w.lower()
    if k in memo: return memo[k]
    r=None
    if k in ODD and k not in ("pa","po"): r=ODD[k]
    elif k not in K and len(k)>2:
        c=[k[:i]+"rt"+k[i:] for i in range(len(k)+1)]; c=[x for x in c if x in K]
        if not c: c=[y[:j]+"rt"+y[j:] for y in (k[:i]+"rt"+k[i:] for i in range(len(k)+1)) for j in range(len(y)+1)]; c=[x for x in c if x in K]
        r=c[0] if c else None
    memo[k]=r; return r
def fix(t):
    def f(m):
        w=m.group(0); r=one(w); return w if not r else r.capitalize() if w[0].isupper() else r
    return re.sub(r"[A-Za-z]+",f,t)
if __name__=="__main__":
    import collections
    for f in ("tr/syn2.json","tr/syn.json"):
        S=json.load(open(f)); n=0; C=collections.Counter(); ex=[]
        for r in S:
            t=r[1] if isinstance(r,list) else r["text"]; b=[w for w in re.findall(r"[A-Za-z]+",t) if one(w)]
            if b: n+=1; C.update(x.lower() for x in b); ex.append(t)
        print(f,len(S),"sentences with a broken word",n,C.most_common(60)); print(ex[:8])
