# Candidates for the app's word list: words used in many surgical case reports, medical exam words, Indian brand names
import re,json,collections,glob,sys,pyarrow.parquet as pq
P="/home/user/pulse-read/model/words.txt"; L=[l.split() for l in open(P).read().rstrip("\n").split("\n")]; K={w.lower() for l in L for w in l}
DF=json.load(open("lm/df.json")); ex=collections.Counter()
for f in ("txt/medmcqa-test.parquet","txt/medmcqa-val.parquet"):
    for r in pq.read_table(f).to_pylist(): ex.update(set(re.findall(r"\b[a-z]{4,}\b"," ".join(str(v) for v in r.values() if isinstance(v,str)).lower())))
print("exam words",len(ex))
rep={w:n for w,n in DF.items() if n>=4 and w not in K}; exm={w:n for w,n in ex.items() if n>=4 and w not in K and w not in rep}
ALL={**{w:10**6 for w in K},**{w:n for w,n in DF.items() if w not in K}}
def near(w):
    out=[]; A="abcdefghijklmnopqrstuvwxyz"
    for i in range(len(w)+1):
        c=[w[:i]+w[i+1:]] if i<len(w) else []
        c+=[w[:i]+a+w[i:] for a in A]
        if i<len(w): c+=[w[:i]+a+w[i+1:] for a in A]
        if i<len(w)-1: c.append(w[:i]+w[i+1]+w[i]+w[i+2:])
        out+=c
    return {x for x in out if x!=w and len(x)>3}
fine=lambda w,x: {w,x}=={w.rstrip("s"),w.rstrip("s")+"s"} or w.replace("ae","e").replace("oe","e")==x.replace("ae","e").replace("oe","e") or w.replace("is","iz")==x.replace("is","iz") or w.rstrip("aeimsld")==x.rstrip("aeimsld")
sus={}
for w,n in {**rep,**exm}.items():
    c=[x for x in near(w) if ALL.get(x,0)>=8*max(n,1) and not fine(w,x)]
    if c and len(w)>5: sus[w]=(n,sorted(c,key=lambda x:-ALL[x])[:2])
DR=re.compile(r"(mab|nib|cillin|mycin|micin|azole|april|sartan|statin|olol|dipine|caine|curium|curonium|platin|taxel|parin|xaban|tidine|setron|floxacin|cycline|penem|cef[a-z]+|vir|gliptin|gliflozin|glutide|semide|thiazide|lukast|oxetine|azepam|barbital|triptan|dronate|ciclib|limus|rubicin|tecan|trexate|uracil|citabine|profen|coxib|prazole|zosin|terol|sone|solone|onide|amide|statin|fibrate|fungin|quine|bactam|tepase|teplase|kinase|globulin|poietin|grastim|relin|trozole|steride|oxifen|estradiol|gestrel|progesterone)$|^cef")
if __name__=="__main__":
    print("report words",len(rep),"exam words",len(exm),"suspicious",len(sus)); print("SUS"," ".join(f"{w}({n}:{'/'.join(c)})" for w,(n,c) in sorted(sus.items())))
    print("DRUGLIKE"," ".join(w for w in sorted({**rep,**exm}) if DR.search(w)))
