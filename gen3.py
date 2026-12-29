# Third set of practice sentences: oncology, every medical word that was never practised, dates and closing phrases.
import sys,json,re,random,collections
src=open("gen2.py").read(); exec(src[:src.index("# --- words kept out of all practice")]); R=random.Random(303); globals()["pick"]=R.choice
WORD.update({"FOLFOX":"folfox","FOLFIRI":"folfiri","FOLFIRINOX":"folfirinox","CAPOX":"cap ox","XELOX":"zelox","FLOT":"flot","GEMOX":"gem ox","CHOP":"chop","PIPEC":"pie peck","TACE":"tace","TARE":"tare","ALPPS":"alps","RECIST":"re cist","FISH":"fish","KRAS":"k rass","NRAS":"n rass","BRAF":"b raff","BRCA":"bracka","DOTATATE":"dota tate","DOTANOC":"dota nock","LAMN":"lam","NACTRT":None,"ELAPE":"e lape","LEEP":"leep","SBRT":None,"PALND":None})
us1=us
def us(t): return us1(re.sub(r"(?<=[a-z])(gastr|trache|phren|pharyng|laryng|bronch|cric|jejun|pleur)oesoph|\b(gastr|trache|phren|pharyng|laryng|bronch|cric|jejun|pleur)oesoph",lambda m:(m[1] or m[2])+"o~esoph",re.sub(r"\b(adv|exc|inc|rev|superv|ra|pra|appra|uncircumc|circumc|exerc|prec|surpr|dev|improv|prom|comprom|immunocomprom|appr)ised\b",r"\1i~sed",t,flags=re.I),flags=re.I)).replace("~","") # gastro + esophageal
H=set(json.load(open("tr/held.json"))); onc=open("onc/words.txt").read(); SEC={m[1]:[w for l in m[2].strip().split("\n") for w in l.split("|")] for m in re.finditer(r"\[(\w+)\]\n([^\[]+)",onc)}
test={key(x[1]) for f in("sfp","sfn","sfh","sfy") for x in json.load(open(f+".json"))}|{key(x[0]) for x in json.load(open("klines.json"))}|{key(x[2]) for x in json.load(open("onc/lines.json")) if x[0]!="date" and len(x[2].split())>3}
old=[w for f in ("tr/syn.json","tr/syn2.json") for _,w,*_ in json.load(open(f))]; seen={key(w) for w in old}; C=collections.Counter(w for t in old for w in re.findall(r"[a-z]{3,}",t.lower()))
for k in range(4): C.update(w for r in json.load(open(f"tr/eka-{k}.json")) for w in re.findall(r"[a-z]{3,}",us(r["text"].lower())))
def held(t): return any(w in H or us(w) in H for w in re.findall(r"[a-z]+",t.lower()))
out=[]
def add(s,w,kind,again=False):
    s=s.replace("^^","^"); k=key(w)
    if (k in seen and not again) or k in test or held(w) or held(s) or not 1<=len(s.split())<=36: return False
    seen.add(k); out.append((re.sub(r"\s+"," ",s).strip(),re.sub(r"\s+"," ",us(w)).strip(),kind))
    for x in set(re.findall(r"[a-z]{3,}",w.lower())): C[x]+=1
    return True
def end(): return R.choice([(", full stop"," {full stop}")]*6+[(".",".")]*2+[("","")]*2)
def com(): return R.choice([(", comma, "," {comma} ")]*3+[(", ",", ")])
cap=lambda t:t[0].upper()+t[1:]
SP={"HER2":"her two","BRCA1":"bracka one","BRCA2":"bracka two","V600E":"^V six hundred ^E","PD-L1":"^P ^D ^L one","p16":"^P sixteen","p53":"^P fifty three","CDX2":"^C ^D ^X two","S100":"^S hundred","CD117":"^C ^D one one seven","DOG1":"dog one","CD34":"^C ^D thirty four","WT1":"^W ^T one","PAX8":"pax eight","GATA3":"gata three","TTF1":"^T ^T ^F one","D2":"^D two","CC0":"^C ^C zero","CC1":"^C ^C one","SUVmax":"^S ^U ^V max","pCR":"^P ^C ^R","dMMR":"^D ^M ^M ^R","pMMR":"^P ^M ^M ^R","G-CSF":"^G ^C ^S ^F","ER":"^E ^R","PR":"^P ^R","Ki-67":"^K ^I sixty seven","CA 125":"^C ^A one twenty five","CA 19-9":"^C ^A nineteen nine","type 3":"type three","level 2":"level two","7":"seven","20":"twenty"}
def say(t):
    for a in sorted(SP,key=len,reverse=True): t=re.sub(r"(?<![\w^])"+re.escape(a)+r"(?![\w])",SP[a],t)
    return speak(t).replace("-"," ")
# ---- 1. every oncology term, alone, in a list and in a short sentence
TERMS={k:SEC[k] for k in("cancers","sites","operations","findings","markers","therapy")}; ALL=[t for v in TERMS.values() for t in v]
CAR=dict(cancers=["Known case of {}","Biopsy suggestive of {}","{} of the {side} side","Diagnosis {}","Histopathology shows {}","Metastatic {}","Recurrent {}","Final histopathology report {}","Operated case of {}"],sites=["Growth involving the {}","Mass in the {}","Lesion at the {}","{} is free","{} is involved","Dissection around the {}","{} identified and preserved","Clearance of the {}","Tumor is adherent to the {}"],
 operations=["{} done","Planned for {}","Patient underwent {}","Status post {}","{} was performed under general anesthesia","Procedure {}","Posted for {}","Consent taken for {}","{} completed"],findings=["Shows {}","{} seen","No {}","{} present","{} noted","With {}","Evidence of {}"],markers=["{}","Tumor cells are {}","IHC {}","{} on IHC"],therapy=["Planned for {}","Completed {}","Received {}","Started on {}","{} given","Advised {}","After {}"])
for rnd in range(3):
    for k,L in TERMS.items():
        for t in L:
            s=say(t); q=R.random()
            if q<.34: add(s,cap(t),"term")
            elif q<.6: u=R.choice(L); e=end(); c=com(); add(s+c[0]+say(u)+e[0],cap(t)+c[1]+u+e[1],"list")
            else: c=R.choice(CAR[k]).replace("{side}",R.choice(["left","right"])); e=end(); add(c.format(s)+e[0],cap(c.format(t))+e[1],"carrier")
n1=len(out)
# ---- 2. short forms
SF=[x for x in SEC["short"] if x not in("THE","ACT","OS","HL")]; SC=["{} done","Planned for {}","{} noted","Post {}","{} is negative","{} is positive","Underwent {}","{} advised","Status post {}","On {}","{} not done"]
for rnd in range(5):
    for t in SF:
        s=say(t); q=R.random()
        if q<.3: u=R.choice(SF); c=com(); add(s+c[0]+say(u),t+c[1]+u,"short")
        elif q<.45: u,v=R.choice(SF),R.choice(SF); e=end(); add(say(t)+", "+say(u)+" and "+say(v)+e[0],f"{t}, {u} and {v}{e[1]}","short")
        else: c=R.choice(SC); e=end(); add(c.format(s)+e[0],cap(c.format(t)) .replace(cap(t),t)+e[1],"short")
n2=len(out)
# ---- 3. whole sentences
chem=[d for d in SEC["drugs"]]; reg="FOLFOX|FOLFIRI|FOLFIRINOX|CAPOX|FLOT|GEMOX|CHOP|BEP|ABVD|TPF|DCF|AC|paclitaxel and carboplatin|gemcitabine and cisplatin|docetaxel and cyclophosphamide|cisplatin and etoposide|capecitabine and oxaliplatin|5-FU and leucovorin|weekly paclitaxel|weekly cisplatin".split("|")
def n(a,b): x=R.randint(a,b); return num(x),str(x)
def tnm(): 
    t,k,m=R.choice("1 2 3 3 4 4".split()),R.choice("0 0 1 1 2 3".split()),R.choice("0 0 0 1".split()); p=R.choice(["","","c","p","yp"]); sub=R.choice(["","","","a","b"]); w=dict(zip("01234","zero one two three four".split())); return " ".join([" ".join("^"+x.upper() for x in p),"^T",w[t],("^"+sub.upper()) if sub else "","^N",w[k],"^M",w[m]]),f"{p}T{t}{sub}N{k}M{m}"
def stage(): a,b=R.choice([("one","1"),("two","2"),("three","3"),("three","3"),("four","4")]); c=R.choice(["","A","A","B","B","C"]); return f"stage {a}"+(f" ^{c}" if c else ""),f"stage {b}{c}"
def dec(a,b): return frac(a,b)
g=dict(cancer=lambda:R.choice(SEC["cancers"]),op=lambda:R.choice(SEC["operations"]),site=lambda:R.choice(SEC["sites"]),find=lambda:R.choice(SEC["findings"]),mark=lambda:R.choice(SEC["markers"]),ther=lambda:R.choice(SEC["therapy"]),chem=lambda:R.choice(chem),reg=lambda:R.choice(reg),sf=lambda:R.choice(SF),tnm=tnm,stage=stage,cyc=lambda:n(1,8),nodes=lambda:n(1,12),of=lambda:n(13,42),gy=lambda:R.choice([("sixty gray in thirty fractions","60 gray in 30 fractions"),("sixty six gray in thirty three fractions","66 gray in 33 fractions"),("fifty gray in twenty five fractions","50 gray in 25 fractions"),("fifty point four gray in twenty eight fractions","50.4 gray in 28 fractions"),("forty five gray in twenty five fractions","45 gray in 25 fractions"),("forty gray in fifteen fractions","40 gray in 15 fractions"),("thirty gray in ten fractions","30 gray in 10 fractions"),("twenty five gray in five fractions","25 gray in 5 fractions"),("eight gray in one fraction","8 gray in 1 fraction")]),
 suv=lambda:dec(2,24),pci=lambda:n(0,39),cc=lambda:n(0,3),ccx=lambda:(lambda x:("^C ^C "+x[0],"CC"+x[1]))(n(0,3)),hip=lambda:R.choice(["cisplatin","mitomycin C","oxaliplatin","doxorubicin","paclitaxel"]),ecog=lambda:n(0,3),grade=lambda:n(1,4),mm=lambda:n(1,20),cm=lambda:dec(1,14),pct=lambda:R.choice([(num(x),str(x)) for x in(1,5,10,15,20,25,30,40,50,60,70,80,90)]),lev=lambda:R.choice([("level one ^B","level 1B"),("level two ^A","level 2A"),("level two ^B","level 2B"),("level three","level 3"),("level four","level 4"),("level five","level 5"),("level one to four","level 1 to 4"),("level one to five","level 1 to 5"),("level two to four","level 2 to 4")]),
 seg=lambda:n(2,8),diff=lambda:R.choice(["well","moderately","poorly"]),date=date,mgd=lambda:R.choice([("twenty milligrams","20 mg"),("four hundred milligrams","400 mg"),("two point five milligrams","2.5 mg"),("five hundred milligrams","500 mg"),("one hundred milligrams","100 mg"),("seventy five milligrams","75 mg"),("fifty milligrams","50 mg"),("one milligram","1 mg"),("twenty five milligrams","25 mg"),("two hundred milligrams","200 mg")]),freq=lambda:R.choice([("once daily","once daily"),("twice daily","twice daily"),("weekly","weekly"),("every three weeks","every 3 weeks"),("every two weeks","every 2 weeks")]),side=lambda:R.choice(["left","right"]),ca=lambda:R.choice([("^C ^A one twenty five","CA 125"),("^C ^A nineteen nine","CA 19-9"),("^C ^E ^A","CEA"),("^A ^F ^P","AFP"),("^P ^S ^A","PSA"),("^L ^D ^H","LDH"),("beta ^H ^C ^G","beta HCG")]),val=lambda:R.choice([dec(1,60),n(20,900)]),mins=lambda:R.choice([("sixty","60"),("ninety","90"),("thirty","30")]),deg=lambda:R.choice([("forty one","41"),("forty two","42"),("forty three","43")]))
T="""Known case of {cancer}<,> {stage}
{cancer} of the {side} side<,> {tnm}
Clinical stage {tnm}
Final stage {tnm}<,> {stage}
Patient is a known case of {cancer} operated in {date}
Biopsy shows {diff} differentiated {cancer}
Biopsy from the {site} shows {cancer}
Histopathology shows {cancer} with {find}
PET CT shows FDG avid lesion in the {site} with SUV max of {suv}
PET CT shows {find}<,> no distant metastasis
PET CT done in {date} shows no residual disease
CECT shows a mass of {cm} cm involving the {site}
MRI pelvis shows growth at {cm} cm from the anal verge
Completed {cyc} cycles of {reg}
Received {cyc} cycles of neoadjuvant chemotherapy with {reg}
{cyc} cycles of {reg} completed in {date}
Started on {chem} {mgd} {freq}
Tablet {chem} {mgd} {freq}
Injection {chem} {mgd} {freq}
On {chem} and {chem}
Maintenance {chem} {freq}
Planned for {op} and {op}
Planned for {ther} followed by surgery
Underwent {op} followed by {ther}
{op} with {op} done
{op} done on {date}
{nodes} out of {of} lymph nodes positive
{nodes} out of {of} nodes show metastasis
All margins are free<,> closest margin is {mm} mm
Depth of invasion is {mm} mm<,> {find}
{find}<,> {find}
Tumor size {cm} cm<,> {find}
IHC shows {mark} and {mark}
ER {pct} percent<,> PR {pct} percent<,> HER2 negative
ER positive<,> PR positive<,> HER2 negative<,> Ki-67 is {pct} percent
Peritoneal cancer index {pci}<,> CC score {cc}
PCI was {pci}<,> {ccx} achieved
HIPEC with {hip} at {deg} degrees for {mins} minutes
HIPEC given with mitomycin C for {mins} minutes
{gy} given
External beam radiotherapy {gy} completed
Post op radiotherapy {gy}
{ca} is {val}
{ca} raised to {val}
Neck dissection {lev} done on the {side} side
{side} neck dissection {lev}
Lymph node at {lev} is enlarged
Lesion in segment {seg} of the liver
ECOG performance status {ecog}
Grade {grade} mucositis<,> grade {grade} neutropenia
Tumor is involving the {site} and the {site}
{site} and {site} are free
No {find}<,> no {find}
Discussed in multidisciplinary tumor board<,> planned for {ther}
Recurrence in the {site}<,> planned for {op}
Omental caking with ascites<,> planned for cytoreductive surgery
{sf} positive<,> {sf} negative
Reconstruction with {op}
Tumor mobilized and {op} completed
{site} cleared<,> {site} preserved""".split("\n"); one=dict(x.split("=") for x in "5-FU=five ^F ^U".split("|"))
def fill(t):
    s=[];w=[]
    for p in re.split(r"(\{\w+\}|<,>)",t):
        if not p: continue
        if p=="<,>": c=com(); s.append(c[0]); w.append(c[1])
        elif p[0]=="{": v=g[p[1:-1]](); a,b=v if isinstance(v,tuple) else (say(v.replace("5-FU","five ^F ^U")),v); s.append(a); w.append(b)
        else: s.append(say(p.replace("cm","centimeters").replace(" mm"," millimeters"))); w.append(p)
    a="".join(s); b="".join(w).replace(" percent","%"); return a,cap(b)
c0=0
while c0<3000:
    for t in R.sample(T,len(T)): s,w=fill(t); e=end(); c0+=add(s+e[0],w+e[1],"cancer")
n3=len(out)
# ---- 4. medical words that were never practised, three in a row, and some alone
new=[w for w in W[0]+W[2] if C[w.lower()]+C[us(w.lower())]==0 and len(w)>4 and w.lower() not in H and us(w.lower()) not in H]; R.shuffle(new); print("medical words never practised:",len(new))
for i in range(0,len(new)-2,3):
    q=new[i:i+3]; c=com(); d=com(); e=end(); add(q[0]+c[0]+q[1]+d[0]+q[2]+e[0],cap(q[0])+c[1]+q[1]+d[1]+q[2]+e[1],"new")
for w in new[::4]: add(w,cap(w),"new")
n4=len(out)
# ---- 5. dates, closing phrases, commands
for i in range(650):
    d=R.randint(1,31); m=R.choice([x for x in MONTHS if not(d>28 and x=="February") and not(d==31 and x in"April June September November")]); y=year(); a,b=R.choice([("review on ","Review on ")]*2+[("","")]*3+[("dated ","Dated "),("operated on ","Operated on "),("follow up on ","Follow up on "),("admitted on ","Admitted on "),("discharged on ","Discharged on "),("scan done on ","Scan done on "),("since ","Since ")]); o=R.choice([ORD[d-1]]*4+[num(d)]); e=end(); yy=R.random()<.85; add(f"{a}{o} {m}{' '+y[0] if yy else ''}{e[0]}",f"{b}{suffix(d) if o!=num(d) else d} {m}{' '+y[1] if yy else ''}{e[1]}","date")
CL="""abdomen closed in layers|wound closed in layers|abdomen closed over a drain|abdomen closed in layers over a drain|closed in layers over a drain|wound closed over a suction drain|neck closed in layers over a drain|drain placed|drain secured with silk|hemostasis achieved|hemostasis secured|hemostasis confirmed|complete hemostasis achieved|saline wash given|warm saline wash given|peritoneal lavage given|mop count correct|instrument and mop count correct|counts verified and correct|sterile dressing applied|dressing done|specimen sent for histopathology|specimen sent for HPE|specimen sent for frozen section|specimen oriented and sent|margins negative on frozen section|skin closed with staplers|skin closed with 3-0 Ethilon|sheath closed with loop PDS|rectus sheath closed with 1-0 Prolene|fascia closed with 1-0 Vicryl|subcutaneous tissue approximated with 2-0 Vicryl|patient extubated on table|patient extubated and shifted to recovery|patient shifted to ICU|patient shifted to ward|patient tolerated the procedure well|procedure uneventful|post op period uneventful|estimated blood loss was minimal|no intra op complications|flap inset done|flap viability confirmed|anastomosis done with circular stapler|air leak test negative|donuts complete|stoma matured|ureters identified and preserved|nerve preserved|vessels ligated and divided|pedicle ligated and divided|adhesions released|abdomen opened|abdomen explored|no ascites|no peritoneal deposits|no liver metastasis|tumor resected en bloc|en bloc resection done|lymph nodes cleared|nodal clearance done""".split("|")
for i in range(900):
    q=R.sample(CL,R.choice([1,2,2,3])); s="";w=""
    for j,x in enumerate(q):
        x=x.strip(); c=com() if j else ("",""); s+=c[0]+say(re.sub(r"\b(\d)-0\b",lambda m:ones[int(m[1])]+" zero",x)); w+=c[1]+x
    e=end(); add(s+e[0],cap(w)+e[1],"close")
for c in CMD:
    for _ in range(3): out.append((c[0],c[1],"cmd"))
R.shuffle(out); json.dump(out,open("tr/syn3.json","w")); print("terms %d, short forms %d, cancer sentences %d, new words %d, dates and closing %d, all %d"%(n1,n2-n1,n3-n2,n4-n3,len(out)-n4,len(out)))
K=collections.defaultdict(list); [K[k].append((s,w)) for s,w,k in out]
for k,L in K.items(): print("--",k,len(L)); [print("    ",s,"  =>  ",w) for s,w in L[:7]]
