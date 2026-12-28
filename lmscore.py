# lmscore.py <names>: words wrong on tuning speakers (tu) and exam speakers (te)
import sys,json,re,os; sys.path.insert(0,"."); names=sys.argv[1:]; show=os.environ.get("SHOW")
import numpy as np; src=open("evalm.py").read(); t=open("targets.py").read(); exec(t[t.index("NW={"):t.index("KN=set")]); exec(src[src.index("def words(t)"):src.index("used=json.load")])
from data import eka; E,tr,tu,te=eka(); Q=[("te",r) for r in te if r["err"][0]<=max(3,.8*r["err"][1])]+[("tu",r) for r in tu if r["err"][0]<=max(3,.8*r["err"][1])]; ref=json.load(open("ev/real.json")); assert len(ref)==len(Q) and all(a==b[1]["text"] for a,b in zip(ref,Q)),"order"
sets=["tu long","tu short"]+(["te long","te short"] if os.environ.get("EXAM") else [])
for n in names:
    H={}; [H.update(json.load(open(f"lm/out-{n}-{k}.json"))) for k in range(4) if os.path.exists(f"lm/out-{n}-{k}.json")]; R={s:[0,0,0,0,0,0,0] for s in sets}
    for i,(s,r) in enumerate(Q):
        k=f"{s} {'long' if r['n']>96000 else 'short'}"
        if k not in R or str(i) not in H: continue
        e,m,hit=errs(H[str(i)],r["text"]); a=R[k]; a[0]+=e; a[1]+=m; a[2]+=e==0; a[3]+=1
        for w,ok,g in hit:
            if w[0]!="_" and w in drugs: a[4]+=ok; a[5]+=1
        a[6]+=len({w for w in words(H[str(i)]) if w in drugs and w not in set(words(r["text"])) and len(w)>3})
        if show==n and s=="tu" and e: print("   ",r["text"][:100],"|",H[str(i)][:110])
    print("%-16s"%n,"  ".join("%s %.1f%% (%d/%d right, drugs %d/%d, wrong drug %d)"%(s,100*a[0]/max(1,a[1]),a[2],a[3],a[4],a[5],a[6]) for s,a in R.items()))
