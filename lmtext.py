# Text for the language guide, written the way the speech model writes.
import csv,glob,json,re,random,sys; sys.path.insert(0,"."); R=random.Random(9)
import pyarrow.parquet as pq
g={}; src=open("gen2.py").read(); a=src.index("import pyarrow"); b=src.index("isMed=lambda"); exec("import sys,json,re,random,collections,csv,glob\nsys.argv=['gen.py']; src2=open('gen.py').read(); exec(src2.split('if __name__')[0])\n"+src[a:b])
R=random.Random(9); out=[]
MM={"mm":"mm","cm":"cm","ml":"ml","cc":"cc"}
def style(x): # one sentence -> how a doctor may dictate it
    x=x.strip(); end=x[-1:] if x[-1:] in ".?" else ""; x=x.rstrip(" .,;:?"); k=R.random()
    if len(x)<2: return
    if k<.55: x=re.sub(r"\s*[,;]\s+"," {comma} ",x); x=re.sub(r":\s+",R.choice([" {colon sign} "," "]),x); x+=" {full stop}" if end or R.random()<.6 else ""
    elif k<.8: x=re.sub(r"\s*;\s+",", ",x); x+="." if end or R.random()<.5 else ""
    else: x=re.sub(r"\s*[,;:]\s+"," ",x)
    if R.random()<.04: x+=" "+R.choice(["{new line}","{new line}","{next line}","{next section}","{next point}","{new paragraph}"])
    out.append(x)
def sizes(t):
    t=re.sub(r"(\d)\s*(?:x|X|by|×)\s*(\d)",r"\1x\2",t); t=re.sub(r"\s*-\s*(centimeters?|cm|millimeters?|mm)\b",r" \1",t); 
    for a,b in(("centimeters?","cm"),("millimeters?","mm"),("milliliters?","ml"),("milligrams?","mg"),("micrograms?","mcg"),("mL","ml")): t=re.sub(rf"(\d)\s*{a}\b",rf"\1 {b}",t)
    t=re.sub(r"\b(\d+)-year-old\b",r"\1-year-old",t); return re.sub(r"#(\d)",r"\1",t)
csv.field_size_limit(10**9); done=set(); n=0
for r in csv.DictReader(open(glob.glob("../data/mts/mtsamples.csv")[0],newline="",encoding="utf8")):
    t=r.get("transcription") or ""; k=t[:300]
    if k in done: continue
    done.add(k); t=sizes(t); t=re.sub(r"\s+"," ",t)
    t=re.sub(r"\b([A-Z][A-Z /&-]{5,}):\s*,?",lambda m:". "+m[1].capitalize()+(": " if R.random()<.5 else ". "),t) # headings
    rep=1 if re.search("Surgery|Urology|Gyn|Ortho|Gastro|ENT|Oto",r.get("medical_specialty") or "") else 1
    for x in re.split(r"(?<=[a-z0-9%)]{2}[.?])\s*,?\s*(?=[A-Z0-9])",t):
        x=x.strip(" ,.-") + "."
        if len(x)<4 or len(x)>400: continue
        if x.isupper() and len(x)>12: x=x.capitalize()
        for _ in range(rep): style(us(x))
        n+=1
print("report sentences",n,len(out)); fixw={}
@functools.lru_cache(None)
def repair(w):
    if not broken(w): return w
    c=[w[:i]+"rt"+w[i:] for i in range(len(w)+1) if w[:i]+"rt"+w[i:] in CM]; c=list(dict.fromkeys(c)); return c[0] if len(c)==1 else w
for f in("val","test"):
    for r in pq.read_table(f"txt/medmcqa-{f}.parquet").to_pylist():
        rep=1
        for o in("opa","opb","opc","opd"):
            x=(r[o] or "").strip()
            if 2<len(x)<120: x=re.sub(r"[a-z]+",lambda m:repair(m[0]),x); [style(us(x)) for _ in range(rep)]
        for x in re.split(r"(?<=[a-z)])\s*[.;:?]+\s*(?=[A-Z])|\n|[*•]",(r["question"] or "")+"\n"+(r["exp"] or "")):
            x=re.sub(r"[a-z]+",lambda m:repair(m[0]),re.sub(r"\s+"," ",x or "").strip())
            if 8<len(x)<350: [style(us(x)+".") for _ in range(rep)]
print("with exam text",len(out))
pn=0; DF=collections.Counter()
for f in sorted(glob.glob("txt/pmc/*.txt")):
    t=open(f).read(); t=re.sub(r"\((?:Figs?|Tables?|Figures?)[^)]*\)|\([^)]{60,}\)","",t); t=sizes(t.replace("\u2009"," ").replace("\xa0"," ").replace("–","-").replace("’","'")); DF.update(set(re.findall(r"\b[a-z]{4,}\b",t)))
    for x in re.split(r"(?<=[a-z0-9%)]{2}[.?])\s+(?=[A-Z0-9])|\n",t):
        x=re.sub(r"\s+"," ",x).strip()
        if not 12<len(x)<330 or re.search(r"\b(Figure|Fig|Table|et al|authors?|study|studies|literature|reported)\b",x): continue
        style(us(x)); pn+=1
print("case report sentences",pn,"articles",len(glob.glob("txt/pmc/*.txt"))); json.dump(DF,open("lm/df.json","w"))
for s,w in json.load(open("tr/syn.json")): out.extend([w])
for s,w,k in json.load(open("tr/syn2.json")): out.extend([w])
sys.argv=["x"]; from data import eka,Set; E,tr,tu,te=eka()
for r in tr: out.extend([r["t"]])
for n in ["cv-1","cv-2"]: 
    for r in json.load(open(f"tr/{n}.t.json")): out.append(r["t"])
for k in range(6):
    for r in json.load(open(f"tr/np-{k}.json")): style(r["text"]+".")
W5=lambda t:(lambda w:{" ".join(w[i:i+5]) for i in range(len(w)-4)})(re.sub(r"\{[^}]*\}"," ",t.lower()).translate(str.maketrans({c:" " for c in ".,;:()/-"})).split())
bad=set().union(*[W5(r["text"]) for r in tu+te]); bad0={re.sub(r"[^a-z0-9]","",r["text"].lower()) for r in tu+te}; m=len(out); out=[x for x in out if not (W5(x)&bad) and re.sub(r"\{[^}]*\}|[^a-z0-9]","",x.lower()) not in bad0]; print("all",len(out),"left out because they are test texts",m-len(out))
R.shuffle(out); open("lm/text.txt","w").write("\n".join(re.sub(r"\s+"," ",x) for x in out)); print("words",sum(len(x.split()) for x in out)); [print("  ",x[:150]) for x in out[:16]]
