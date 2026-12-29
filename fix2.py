# The misspelled practice lines of the second round, with the right spelling, as a small set of their own.
import json,re,numpy as np
F=[("advized","advised"),("Advized","Advised"),("incized","incised"),("Incized","Incised"),("raized","raised"),("Raized","Raised"),("excized","excised"),("Excized","Excised"),("gastresophageal","gastroesophageal"),("Gastresophageal","Gastroesophageal")]
o=[];at=0;f=open("tr/syn2fix.i16","wb")
for k in range(5):
    J=json.load(open(f"tr/syn2-{k}.json")); X=np.memmap(f"tr/syn2-{k}.i16","int16","r")
    for r in J:
        t=r["text"]
        for a,b in F: t=t.replace(a,b)
        if t!=r["text"]: X[r["at"]:r["at"]+r["n"]].tofile(f); o.append({**r,"at":at,"text":t}); at+=r["n"]
json.dump(o,open("tr/syn2fix.json","w")); print(len(o),"lines",o[0]["text"],"|",o[5]["text"])
