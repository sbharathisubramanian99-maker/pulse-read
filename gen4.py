# Third set of practice sentences: oncology, every medical word that was never practised, dates and closing phrases.
import sys,json,re,random,collections
src=open("gen2.py").read(); exec(src[:src.index("# --- words kept out of all practice")]); R=random.Random(404); globals()["pick"]=R.choice
WORD.update({"FOLFOX":"folfox","FOLFIRI":"folfiri","FOLFIRINOX":"folfirinox","CAPOX":"cap ox","XELOX":"zelox","FLOT":"flot","GEMOX":"gem ox","CHOP":"chop","PIPEC":"pie peck","TACE":"tace","TARE":"tare","ALPPS":"alps","RECIST":"re cist","FISH":"fish","KRAS":"k rass","NRAS":"n rass","BRAF":"b raff","BRCA":"bracka","DOTATATE":"dota tate","DOTANOC":"dota nock","LAMN":"lam","NACTRT":None,"ELAPE":"e lape","LEEP":"leep","SBRT":None,"PALND":None})
us1=us
def us(t): return us1(re.sub(r"(?<=[a-z])(gastr|trache|phren|pharyng|laryng|bronch|cric|jejun|pleur)oesoph|\b(gastr|trache|phren|pharyng|laryng|bronch|cric|jejun|pleur)oesoph",lambda m:(m[1] or m[2])+"o~esoph",re.sub(r"\b(adv|exc|inc|rev|superv|ra|pra|appra|uncircumc|circumc|exerc|prec|surpr|dev|improv|prom|comprom|immunocomprom|appr)ised\b",r"\1i~sed",t,flags=re.I),flags=re.I)).replace("~","") # gastro + esophageal
H=set(json.load(open("tr/held.json"))); onc=open("onc/words.txt").read(); SEC={m[1]:[w for l in m[2].strip().split("\n") for w in l.split("|")] for m in re.finditer(r"\[(\w+)\]\n([^\[]+)",onc)}
test={key(x[1]) for f in("sfp","sfn","sfh","sfy") for x in json.load(open(f+".json"))}|{key(x[0]) for x in json.load(open("klines.json"))}|{key(x[2]) for x in json.load(open("onc/lines.json")) if x[0]!="date" and len(x[2].split())>3}
old=[w for f in ("tr/syn.json","tr/syn2.json","tr/syn3.json") for _,w,*_ in json.load(open(f))]; seen={key(w) for w in old}; C=collections.Counter(w for t in old for w in re.findall(r"[a-z]{3,}",t.lower()))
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
cap=lambda t:t if re.match(r"(?:y?[cp]T\d|yp|pCR|[dp]MMR)",t) else t[0].upper()+t[1:]
SP={"HER2":"her two","BRCA1":"bracka one","BRCA2":"bracka two","V600E":"^V six hundred ^E","PD-L1":"^P ^D ^L one","p16":"^P sixteen","p53":"^P fifty three","CDX2":"^C ^D ^X two","S100":"^S hundred","CD117":"^C ^D one one seven","DOG1":"dog one","CD34":"^C ^D thirty four","WT1":"^W ^T one","PAX8":"pax eight","GATA3":"gata three","TTF1":"^T ^T ^F one","D2":"^D two","CC0":"^C ^C zero","CC1":"^C ^C one","SUVmax":"^S ^U ^V max","pCR":"^P ^C ^R","dMMR":"^D ^M ^M ^R","pMMR":"^P ^M ^M ^R","G-CSF":"^G ^C ^S ^F","ER":"^E ^R","PR":"^P ^R","Ki-67":"^K ^I sixty seven","CA 125":"^C ^A one twenty five","CA 19-9":"^C ^A nineteen nine","type 3":"type three","level 2":"level two","7":"seven","20":"twenty"}
def say(t):
    for a in sorted(SP,key=len,reverse=True): t=re.sub(r"(?<![\w^])"+re.escape(a)+r"(?![\w])",SP[a],t)
    return speak(t).replace("-"," ")
SF=[x for x in SEC["short"] if x not in("THE","ACT","OS","HL")]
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

# ---- extra practice for what is still confused: days that sound alike, stages, TNM, neck levels, scores
DAY=[20,20,20,28,28,22,22,22,27,2,2,30,30,30,13,3,5,5,12,12,15,14,4,9,19,7,17,21,31,8,18,25,24,1,11]
i=0
while i<620:
    d=R.choice(DAY); m=R.choice([x for x in MONTHS if not(d>28 and x=="February") and not(d==31 and x in"April June September November")]); y=year(); a,b=R.choice([("review on ","Review on "),("on ","On ")]+[("","")]*5+[("dated ","Dated "),("operated on ","Operated on "),("surgery done on ","Surgery done on "),("follow up on ","Follow up on "),("scan dated ","Scan dated ")]); e=end(); yy=R.random()<.8; of=R.choice(["","",""," of"]); i+=add(f"{a}{ORD[d-1]}{of} {m}{' '+y[0] if yy else ''}{e[0]}",f"{b}{suffix(d)}{of} {m}{' '+y[1] if yy else ''}{e[1]}","date")
T="""{tnm}
{tnm}<,> {stage}
{tnm} disease
Clinically {tnm}
Pathologically {tnm}
{stage}
{stage} disease
{cancer}<,> {stage}
{cancer}<,> {tnm}
Carcinoma {org} {stage}
Carcinoma {org} {tnm}
Carcinoma {org}<,> {tnm}<,> {stage}
Known case of carcinoma {org} {stage}
FIGO {stage}
AJCC {stage}
Neck dissection {lev}
{lev} nodes cleared
Node at {lev}
Enlarged node at {lev}
{ccx} achieved
{ccx} resection
PCI {pci}
PCI was {pci}<,> {ccx}
CC score {cc}
Ki-67 {pct} percent
Ki-67 index is {pct} percent
ER positive<,> PR negative<,> HER2 positive
ER negative<,> PR negative<,> HER2 negative
HER2 equivocal
KRAS wild type
KRAS mutant
NRAS wild type<,> BRAF wild type
MSI high
MSS
dMMR
pMMR
Mismatch repair {dp}
Mismatch repair {dp}<,> {tnm}
Tumor budding {dg}
{ca} {val}
SUV max {suv}
DOTATATE PET CT done
DOTANOC PET CT shows uptake in the liver
PSMA PET CT shows FDG avid nodes
{cyc} cycles of {reg}
Post {cyc} cycles of {reg}
Received {cyc} cycles of {reg}
{reg} given for {cyc} cycles
Post NACTRT
NACTRT completed in {date}
Post NACT {cyc} cycles
{gy}
{gy} completed in {date}""".split("\n")
g.update(org=lambda:R.choice("tongue|breast|cervix|ovary|rectum|colon|stomach|esophagus|gallbladder|buccal mucosa|larynx|thyroid|endometrium|prostate|bladder|lung|pancreas|vulva|penis|hypopharynx|floor of mouth".split("|")),dp=lambda:R.choice(["proficient","deficient"]),dg=lambda:R.choice(["low","high","intermediate"]))
c0=0
while c0<1500:
    for t in R.sample(T,len(T)): s,w=fill(t); e=end(); c0+=add(s+e[0],w+e[1],"stage")
for t in ["gastric pull up","transhiatal esophagectomy with gastric pull up","gastric pull up done","stomach pull up","free fibula flap","free fibula osteocutaneous flap done","supraomohyoid neck dissection","bilateral supraomohyoid neck dissection","total mesorectal excision done","complete mesocolic excision with central vascular ligation","locoregional recurrence seen","no locoregional recurrence","pseudomyxoma peritonei","peritonei","mismatch repair proficient tumor","mismatch repair deficient tumor","completeness of cytoreduction score zero","completeness of cytoreduction score one","bevacizumab","trastuzumab","cetuximab","pembrolizumab","nivolumab","radioiodine ablation done","ulceroproliferative growth seen","ulceroinfiltrative growth","well differentiated","high grade serous carcinoma","chemoport inserted","chemoport removed","thorough peritoneal lavage given","thorough saline wash given","resection margins are free","all resection margins are free","perineural invasion absent","lymphovascular invasion absent","adhesions released","ports inserted under vision","pneumoperitoneum created with Veress needle"]:
    for _ in range(4): e=end(); w=re.sub(r"score zero","score 0",re.sub("score one","score 1",t)); out.append((say(t)+e[0],cap(us(w))+e[1],"again"))
AD=json.load(open("onc/added.json")); EP={x:x.capitalize() for x in "klatskin krukenberg kaposi wilms ivor lewis mckeown hurthle wertheim hickman pringle burkitt sugarbaker karnofsky siewert couinaud breslow billroth pancoast bricker studer hautmann witzel stamm janeway limberg karapandzic estlander bakamjian schobinger groshong broviac masaoka fuhrman virchow marjolin blumer troisier cowden sertoli leydig brenner sternberg blumgart heald mikulicz finney jaboulay heineke meigs schauta piver querleu karydakis gillies provox boari".split()}; EP["mckeown"]="McKeown"; EP["ivor"]="Ivor Lewis"
nm=lambda x: EP.get(x,x)
for rnd in range(3):
    for x in AD["common"]+([] if rnd else AD["rest"]):
        c=R.choice(["{}","{} noted","{} done","shows {}","history of {}"]) if x not in EP else R.choice(["{}","{} procedure","{} technique","{} classification"]); e=end(); w=nm(x); out.append((c.format(w)+e[0],cap(us(c.format(w)))+e[1],"word"))
    for x in AD["drugs"]+AD["brands"]:
        w=x if x in AD["drugs"] else x.capitalize(); q=dose(); f=freq(); e=end(); k=R.random(); fm=R.choice(["Injection","Tablet","Injection","Capsule"]); fs=speak(f[0]) if f[0].isupper() else f[0]
        out.append((f"{fm} {w} {q[0]}{e[0]}",f"{fm} {w} {q[1]}{e[1]}","drug") if k<.4 else (f"{fm} {w} {q[0]} {fs}{e[0]}",f"{fm} {w} {q[1]} {f[1]}{e[1]}","drug") if k<.7 else (w,cap(w),"drug"))
R.shuffle(out); out=[(a,re.sub(r"(?<=\d) gray\b"," Gy",b),c) for a,b,c in out]; json.dump(out,open("tr/syn4.json","w")); print(len(out),collections.Counter(k for _,_,k in out))
for s,w,k in out[:40]: print("  ",s,"  =>  ",w)
