import json,sys,numpy as np; sys.path.insert(0,".")
src=open("evalm.py").read(); sys.argv=["evalm.py","orig","0","none"]
import re,os,collections; t=open("targets.py").read(); exec(t[t.index("NW={"):t.index("KN=set")]); exec(src[src.index("def words(t)"):src.index("used=json.load")])
from data import eka,Set; tok=Set.tok; E,tr,tu,te=eka(); q=[r for r in te if r["err"][0]<=max(3,.8*r["err"][1])]
for name in ("realb","realc"):
    a={"sentences":[0,0],"short terms":[0,0]}
    for i,r in enumerate(q):
        y=np.fromfile(f"ev/{name}/{i}.bin","float32").reshape(-1,512).argmax(1); s="";p=-1
        for v in y:
            if v!=p and v>3: s+=tok[v]
            p=v
        e,m,_=errs(s.replace("▁"," ").strip(),r["text"]); k="sentences" if r["n"]>96000 else "short terms"; a[k][0]+=e; a[k][1]+=m
    print(name,{k:"%.1f%%"%(100*x/y) for k,(x,y) in a.items()})
