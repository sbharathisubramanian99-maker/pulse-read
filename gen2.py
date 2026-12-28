# Second set of practice sentences: every operative term, Indian drug names, Indian exam text, and more short pieces.
import sys,json,re,random,collections,csv,glob
sys.argv=["gen.py"]; src=open("gen.py").read(); exec(src.split('if __name__')[0]); R=random.Random(77); globals()["pick"]=R.choice
import pyarrow.parquet as pq
W=[l.split() for l in open("/home/user/pulse-read/model/words.txt").read().split("\n")]; LV=[set(w.lower() for w in l) for l in W]; common=LV[1]; med=LV[0]|LV[2]; drugw=LV[4]|LV[5]; known=set().union(*LV); key=lambda t:re.sub(r"[^a-z0-9]","",t.lower())
WORD.update({"PET":"pet","ORIF":"o riff","CRIF":"c riff","CABG":"cabbage","DEXA":"dexa","COVID":"co vid","AIDS":"aids","ECMO":"eck mo","LEEP":"leap","VATS":"vats","LIMA":"leema","MIPH":"miff","ESWL":None,"LASER":"laser","BPPV":None,"PICC":"pick","SLED":"sled","MIBI":"mibby","RIRS":None,"EUA":None,"AIIMS":"aims","WHO":None,"TRAM":"tram","DIEP":"deep","CAPD":None,"LAVH":None})
AM=[("haem","hem"),("aemi","emi"),("aetiolog","etiolog"),("oedem","edem"),("oesoph","esoph"),("oestr","estr"),("anaesth","anesth"),("tumour","tumor"),("caec","cec"),("foet","fet"),("paediatr","pediatr"),("gynaec","gynec"),("colour","color"),("rrhoea","rrhea"),("pnoea","pnea"),("fibre","fiber"),("centre","center"),("litre","liter"),("metre","meter"),("sulph","sulf"),("faec","fec"),("goitre","goiter"),("isation","ization"),("ised ","ized "),("leucocyt","leukocyt"),("leucopen","leukopen"),("appendicectomy","appendectomy"),("caesar","cesar"),("behaviour","behavior"),("labour","labor"),("moult","molt"),("ageing","aging"),("defence","defense"),("orthopaed","orthoped"),("coeliac","celiac"),("diarrhoe","diarrhe"),("homoeo","homeo"),("manoeuv","maneuv"),("ulcerat","ulcerat")]
def us(t):
    for a,b in AM: t=t.replace(a,b).replace(a.capitalize(),b.capitalize())
    return written(t)
CM=common|med; import functools
@functools.lru_cache(None)
def broken(w): return w not in med and w not in LV[4] and not (w in common and len(w)>4) and any(w[:i]+"rt"+w[i:] in CM for i in range(len(w)+1))
us0=us; us=functools.lru_cache(None)(lambda t:us0(t))
def clean(x): # only sentences whose every word is a real word; the exam text has words with missing letters
    ws=re.findall(r"[A-Za-z][A-Za-z']*",x)
    for w in ws:
        l=w.lower().replace("'s","").strip("'")
        if w.isupper() and 2<=len(w)<=5: continue
        if len(l)<2 and l not in("a","i"): return None
        if l not in known and us(l) not in known: return None
        if broken(l): return None
    return ws
isMed=lambda w: (w in med or w in drugw or us(w) in med) and w not in common and len(w)>3
# --- words kept out of all practice, to measure later whether new words are also heard better
terms=[]; 
for f in "gen gi gyn head neuroct ortho tools uro extra".split(): terms+=[(w,f) for w in open(f"more/{f}.txt").read().split()]
terms=list(dict(reversed(terms)).items()); R.shuffle(terms); C=collections.Counter()
hold=[w for w,f in terms if len(w)>7 and w in med and f!="tools"][:70]; H=set(hold)
def held(t): return any(w in H or us(w) in H for w in re.findall(r"[a-z]+",t.lower()))
out=[]; seen={key(w) for _,w in json.load(open("tr/syn.json"))}; test={key(x[1]) for f in("sfp","sfn","sfh","sfy") for x in json.load(open(f+".json"))}|{key(x[0]) for x in json.load(open("klines.json"))}
def add(s,w,kind):
    k=key(w)
    if k in seen or k in test or held(w) or held(s) or not 1<=len(s.split())<=34: return False
    seen.add(k); out.append((re.sub(r"\s+"," ",s).strip(),re.sub(r"\s+"," ",us(w)).strip(),kind)); 
    for x in set(re.findall(r"[a-z]{4,}",w.lower())): C[x]+=1
    return True
def end(): return R.choice([(", full stop"," {full stop}")]*6+[(".",".")]*2+[("","")]*2)
cap=lambda t:t[0].upper()+t[1:]
# 1. every operative term, alone, in a list and in a short sentence
base=[w for w,_ in terms if w not in H]; names=re.findall(r'"([^"]{3,40})"|\'([^\']{3,40})\'',open("/home/user/pulse-read/js/terms.js").read().split("const KEEP")[0]); app=[a or b for a,b in names if re.fullmatch(r"[A-Za-z][A-Za-z .-]{2,38}",a or b)]
CARR=["{} done","{} noted","{} was seen","{} was identified","no {}","with {}","evidence of {}","{} identified and preserved","{} placed","patient underwent {}","history of {}","planned for {}","{} is normal","shows {}","mild {}","left {}","right {}","the {} was divided","suggestive of {}","{} was performed under general anesthesia","advised {}","status post {}","Diagnosis {}","Procedure {}"]
for rnd in range(2):
    for t in base+(app if rnd==0 else R.sample(app,len(app)//2)):
        s=speak(t); k=R.random()
        if k<.34: add(s,cap(t),"term")
        elif k<.62: u=R.choice(base+app); e=end(); add(s+", comma, "+speak(u)+e[0],cap(t)+" {comma} "+u+e[1],"list")
        else: c=R.choice(CARR); e=end(); add(c.format(s)+e[0],cap(c.format(t))+e[1],"carrier")
n1=len(out)
# 2. drugs: common ones twice, Indian brand names from Eka's list once
brands=set(open("more/brands.txt").read().split())|{b.lower() for b in B}
def dname(d): return d.capitalize() if d in brands else d
FORM=["Tablet","Tablet","Injection","Capsule","Syrup"]
dl=[d for d in W[4]]*2; R.shuffle(dl)
for d in dl:
    n=dname(d.lower()); k=R.random(); q=dose(); f=freq(); y=days(); e=end()
    if k<.3: fm=R.choice(FORM); add(f"{fm} {n} {q[0]} {speak(f[0]) if f[0].isupper() else f[0]}{e[0]}",f"{fm} {n} {q[1]} {f[1]}{e[1]}","drug")
    elif k<.45: fm=R.choice(FORM); add(f"{fm} {n} {q[0]} {speak(f[0]) if f[0].isupper() else f[0]} for {y[0]}{e[0]}",f"{fm} {n} {q[1]} {f[1]} for {y[1]}{e[1]}","drug")
    elif k<.6: add(f"injection {n} {q[0]} ^I ^V {speak(f[0]) if f[0].isupper() else f[0]}{e[0]}",f"Injection {n} {q[1]} IV {f[1]}{e[1]}","drug")
    elif k<.72: add(n,cap(n),"drug")
    elif k<.84: add(f"{n} {q[0]}",f"{cap(n)} {q[1]}","drug")
    else: c=R.choice(["started on {}","allergic to {}","on {} since two years","{} was stopped before surgery","continue {}","given {} and {}2"]); u=dname(R.choice(W[4])); a=c.replace("{}2",u).replace("{}",n); add(a+e[0],cap(a.replace("two years","2 years"))+e[1],"drug")
n2=len(out)
for r in pq.read_table("txt/indian_drug_mcqa/data/test-00000-of-00001.parquet").to_pylist():
    m=re.fullmatch(r"([A-Z][a-z]{3,}(?: [A-Z][a-z]{3,})?)[ -]*([A-Z]{1,3})?[ -]*(\d{1,4}(?:\.\d+)?)?\s*(mg|Mg|MG|ml|mcg|%|gm|g)?\s*(Tablet|Capsule|Syrup|Injection|Cream|Gel|Ointment|Suspension|Drops?|Sachet|Lotion)?.*",r["medication_name"].strip())
    if not m: continue
    n,suf,num_,un,fm=m.groups(); s=[n];w=[n]
    if suf: s.append(letters(suf)); w.append(suf)
    if num_:
        a,_,b=num_.partition("."); 
        if int(a)>2000: continue
        s.append(num(int(a))+(" point "+" ".join(ones[int(c)] for c in b) if b else "")); w.append(num_)
        if un: v=un.lower().replace("gm","g"); s.append({"mg":"milligram","ml":"M L","mcg":"micrograms","%":"percent","g":"gram"}[v].replace("M L","^M ^L")); w.append(v)
    if fm: s.insert(0,fm); w.insert(0,fm)
    if R.random()<.5: f=freq(); s.append(speak(f[0]) if f[0].isupper() else f[0]); w.append(f[1])
    e=end(); add(" ".join(s)+e[0]," ".join(w)+e[1],"brand")
    if R.random()<.35: add(n,n,"brand")
n3=len(out)
# 3. exam text of Indian medical colleges: answers are short terms, explanations are sentences
P=[r for f in("val","test") for r in pq.read_table(f"txt/medmcqa-{f}.parquet").to_pylist() if r["subject_name"]!="Dental" or R.random()<.15]
short=[];sent=[]
for r in P:
    for o in("opa","opb","opc","opd"):
        x=(r[o] or "").strip(" .;:")
        if re.fullmatch(r"[A-Za-z][A-Za-z' -]{4,60}",x) and len(x.split())<7 and clean(x) and any(isMed(w.lower()) for w in x.split()): short.append(x)
    for x in re.split(r"(?<=[a-z)])\s*[.;:?]+\s*(?=[A-Z])|\n|[*•]|\.\s*$|:\s*$|\?\s*$",(r["question"] or "")+"\n"+(r["exp"] or "")):
        x=re.sub(r"^\s*(?:Ans(?:wer)?|Ref|i\.?e\.?)\b.*?[.:]\s*","",x or "").strip(" .;:-")
        if 4<=len(x.split())<=17 and re.fullmatch(r"[A-Z][A-Za-z ,'-]+",x) and clean(x) and not re.search(r"\b(except|Harrison|Edition|page|following|NOT|FALSE|TRUE|Bailey|Ref|option|All|None)\b",x): sent.append(x)
print("exam text: %d short answers, %d sentences"%(len(set(short)),len(set(sent))))
def choose(L,N,kind): # first the pieces with the words that were practised least
    L=list(dict.fromkeys(L)); R.shuffle(L); got=0
    for lim in (1,2,3,5,8,99):
        for x in L:
            if got>=N: return
            v=[w for w in {us(w) for w in re.findall(r"[a-z]{4,}",x.lower())} if isMed(w)]
            if not v or min(C[w] for w in v)>=lim: continue
            s,w=speak(x),x
            if kind=="exam":
                if R.random()<.7: s=re.sub(r",\s*",", comma, ",s); w=re.sub(r",\s*"," {comma} ",w)
            else: w=cap(x)
            e=end(); got+=add(s.replace("-"," ")+e[0],w+e[1],kind)
choose(short,2300,"answer"); n4=len(out); choose(sent,2000,"exam"); n5=len(out)
# 4. operation reports, words that were practised least first
csv.field_size_limit(10**9); T=[]
for r in csv.DictReader(open(glob.glob("../data/mts/mtsamples.csv")[0],newline="",encoding="utf8")):
    k=(r.get("medical_specialty") or "")
    if not re.search("Surgery|Urology|Gyn|Ortho|Gastro|ENT|Oto|Radiology",k): continue
    for x in re.split(r"(?<=[a-z]{2}[.])\s*,?\s*",r.get("transcription") or ""):
        x=re.sub(r"^[^a-zA-Z]*(?:[A-Z ]{4,}:?,?\s*)*","",x).strip()
        if 4<=len(x.split())<=18 and re.fullmatch(r"[A-Z][A-Za-z ,'-]+[.]",x) and clean(x): T.append(x[:-1])
choose(T,1400,"exam"); n6=len(out)
# 5. short op note pieces: dates, sizes, sutures, short forms, commands
short_t=[t for t in TEMPL if len(re.sub(r"\{\w+\}|<.>"," x ",t).split())<=5 or re.search("LUTS|D lap|CRS|HIPEC|date|scan",t)]; g=0
while g<1700:
    t=R.choice(short_t); s,w=make(t)
    if R.random()<.12: c=pick(CMD); s+=", "+c[0]; w=re.sub(r"[.]$","",w)+" "+c[1]
    g+=add(s,w,"piece")
for c in CMD:
    for _ in range(4): out.append((c[0],c[1],"cmd"))
R.shuffle(out); json.dump(out,open("tr/syn2.json","w")); json.dump(hold,open("tr/held.json","w"))
print("terms %d, drugs %d, brands %d, answers %d, exam %d, reports %d, all %d"%(n1,n2-n1,n3-n2,n4-n3,n5-n4,n6-n5,len(out)))
v=[w for w in C if isMed(w)]; print("different medical words:",len(v),"| of the new operative terms covered:",sum(C[w]>0 or C[us(w)]>0 for w in base),"of",len(base),"| kept out:",hold[:12])
K=collections.defaultdict(list); [K[k].append((s,w)) for s,w,k in out]
for k,L in K.items(): print("--",k,len(L)); [print("    ",s,"  =>  ",w) for s,w in L[:6]]
