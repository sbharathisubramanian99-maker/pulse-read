# Writes practice sentences for op notes and OPD notes: what is said, and what the model should write.
import random,re,json,csv,glob,sys
R=random.Random(11)
ones="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(); tens="_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def num(n):
    if n<20: return ones[n]
    if n<100: return tens[n//10]+(" "+ones[n%10] if n%10 else "")
    if n<1000: return ones[n//100]+" hundred"+(" "+R.choice(["and ",""])+num(n%100) if n%100 else "")
    return num(n//1000)+" thousand"+(" "+num(n%1000) if n%1000 else "")
pick=R.choice
MONTHS="January February March April May June July August September October November December".split()
ORD="first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth".split()+["twenty first","twenty second","twenty third","twenty fourth","twenty fifth","twenty sixth","twenty seventh","twenty eighth","twenty ninth","thirtieth","thirty first"]
def suffix(d): return str(d)+("th" if 10<d<14 else {1:"st",2:"nd",3:"rd"}.get(d%10,"th"))
def year():
    y=pick([2026]*5+[2025]*4+[2027]*2+[2024]*2+list(range(1998,2029)))
    s=(num(y//100)+" "+(num(y%100) if y%100>9 else ("oh "+num(y%100) if y%100 else "hundred"))) if y>=2010 or y<2000 else "two thousand"+(" "+pick(["","and "])+num(y%100) if y%100 else "")
    if y>=2010 and R.random()<.12: s="two thousand "+pick(["","and "])+num(y%100)
    return s,str(y)
def date():
    m=pick(MONTHS+["December","January"]); y=year(); d=R.randint(1,31 if m not in("February","April","June","September","November") else 28); k=R.random()
    if k<.34: return m+" "+y[0],m+" "+y[1]
    if k<.52: return y[0]+" "+m,y[1]+" "+m
    if k<.80: return ORD[d-1]+" "+m+" "+y[0],suffix(d)+" "+m+" "+y[1]
    if k<.90: return ORD[d-1]+" "+pick(["of ",""])+m,suffix(d)+" "+m
    return m+" "+ORD[d-1]+" "+y[0],m+" "+suffix(d)+" "+y[1]
def frac(a,b):
    x=R.randint(a*10,b*10)/10; return (num(int(x)),str(int(x))) if x==int(x) else (num(int(x))+" point "+ones[round(x*10)%10],str(x))
def unit(kind): return {"mm":(pick(["millimetre","millimetre","M M"]),"mm"),"cm":(pick(["centimetre","centimetres","C M"]),"cm"),"ml":(pick(["millilitres","M L"]),"ml"),"mg":(pick(["milligram","milligrams","M G"]),"mg"),"g":(pick(["gram","gram","grams"]),"g"),"mcg":("micrograms","mcg")}[kind]
def join2(a,b): return a[0]+" "+b[0],a[1]+" "+b[1]
def size():
    k=R.random(); a,b=frac(1,12),frac(1,9); u=unit(pick(["cm","cm","cm","mm"])); by=pick(["by","by","into","cross"])
    if k<.65: return f"{a[0]} {by} {b[0]} {u[0]}",f"{a[1]}x{b[1]} {u[1]}"
    c=frac(1,6)
    if k<.8: return f"{a[0]} {by} {b[0]} {by} {c[0]} {u[0]}",f"{a[1]}x{b[1]}x{c[1]} {u[1]}"
    return f"{a[0]} {u[0]}",f"{a[1]} {u[1]}"
MAT="Vicryl Vicryl Vicryl Prolene Prolene Ethilon Ethilon Monocryl silk PDS Mersilk nylon catgut chromic Stratafix polypropylene".split()
def suture():
    n=pick([1,1,1,2,2,2,3,3,3,4,5,6]); m=pick(MAT); 
    if R.random()<.12: return f"number {pick(['one','two'])} {m}",None
    return f"{ones[n]} {pick(['zero','zero','zero','oh'])} {m}",f"{n}-0 {m}"
def mm(): n=pick([5,5,10,10,10,12,12,3,8,11,15]); return num(n)+" "+unit("mm")[0],f"{n} mm"
def ml(): n=pick([20,30,50,50,60,80,100,100,150,200,250,300,400,500,750,1000]); return num(n)+" "+unit("ml")[0],f"{n} ml"
def dose():
    k=R.random()
    if k<.3: a=pick([(num(1),"1"),("one point five","1.5"),(num(2),"2"),("four point five","4.5")]); return join2(a,unit("g"))
    n=pick([5,10,20,25,30,40,40,50,60,75,80,100,125,150,200,250,300,400,500,500,625,650,1000]); return join2((num(n),str(n)),unit("mg"))
def freq():
    return pick([("once daily","once daily"),("twice daily","twice daily"),("thrice daily","thrice daily"),("O D","OD"),("B D","BD"),("T D S","TDS"),("Q I D","QID"),("S O S","SOS"),("H S","HS"),("stat","stat"),("twelve hourly","12 hourly"),("eight hourly","8 hourly"),("six hourly","6 hourly"),("one zero one","1-0-1"),("one one one","1-1-1"),("one zero zero","1-0-0"),("zero zero one","0-0-1"),("at bed time","at bedtime"),("before food","before food"),("after food","after food")])
def days(): n=pick([1,2,3,3,5,5,5,7,7,10,14,15,20,21]); return f"{num(n)} day{'s' if n>1 else ''}",f"{n} day{'s' if n>1 else ''}"
def span():
    n=pick([1,2,2,3,3,4,5,6,6,8,10,12]); u=pick(["day","week","month","month","year"]); u+="s" if n>1 else ""; return f"{num(n)} {u}",f"{n} {u}"
def bp(): a,b=pick(range(90,190,2)),pick(range(56,112,2)); s=lambda n:(ones[n//100]+" "+(num(n%100) if n%100>9 else "oh "+ones[n%100] if n%100 else "hundred")) if n>99 else num(n); return f"{s(a)} by {s(b)}",f"{a}/{b}"
def rng(a,b): 
    def f(): n=R.randint(a,b); return num(n),str(n)
    return f
D=[w for w in open("used.txt").read().split()]; B="Augmentin|Taxim|Taxim O|Monocef|Pantop|Pan D|Dolo 650|Crocin|Calpol|Combiflam|Zerodol SP|Ultracet|Voveran|Emeset|Perinorm|Rantac|Omez|Nexpro|Razo D|Zifi|Cifran|Metrogyl|Flagyl|Magnex|Piptaz|Meronem|Targocid|Clexane|Fragmin|Ecosprin|Clopilet|Deplatt|Atorva|Rosuvas|Telma|Amlong|Concor|Lasix|Dytor|Aldactone|Thyronorm|Eltroxin|Glycomet|Janumet|Galvus|Jardiance|Forxiga|Lantus|Mixtard|Novorapid|Shelcal|Evion|Becosules|Neurobion|Zincovit|Supradyn|Limcee|Livogen|Orofer|Autrin|Montair LC|Levocet|Allegra|Avil|Asthalin|Duolin|Budecort|Foracort|Seroflo|Deriphyllin|Ascoril|Duphalac|Cremaffin|Looz|Dulcolax|Urimax|Veltam|Silodal|Urispas|Cital|Eptoin|Levipil|Gardenal|Tegrital|Gabapin|Wysolone|Medrol|Omnacortil|Betnesol|Dexona|Efcorlin|Pitocin|Methergin|Prostodin|Cytotec|Meprate|Duphaston|Susten|Tranexa|Chymoral Forte|Lyser D|Betadine|Soframycin|T-bact|Megaheal|Fucidin|Candid|Clavam|Moxikind CV|Azithral|Azee|Althrocin|Norflox TZ|Oflox|Zenflox|Gramocef|Cepodem|Ceftum|Phexin|Ampiclox|Novamox|Mahacef|Oframax|Monotax|Pantocid|Levecad|Zosyn|Colistin|Xylocaine|Sensorcaine|Anawin".split("|")
def drug(): d=pick(D) if R.random()<.72 else pick(B); return d,d
def L(s): L=s.split("|"); return lambda:(lambda x:(x,x))(pick(L))
S=dict(date=date,size=size,suture=suture,mm=mm,ml=ml,dose=dose,freq=freq,days=days,span=span,bp=bp,drug=drug,age=rng(18,86),pulse=rng(56,124),pct=rng(88,100),n=rng(2,12),pci=rng(3,34),mins=lambda:pick([("sixty","60"),("ninety","90"),("thirty","30"),("forty five","45"),("one hundred and twenty","120")]),temp=lambda:pick([("forty one","41"),("forty two","42"),("forty three","43"),("forty three point five","43.5")]),
fr=lambda:(lambda n:(num(n)+" French",f"{n} French"))(pick([12,14,16,16,18,20,24,28,32])),hb=lambda:frac(6,16),cr=lambda:frac(0,6),
pos=L("supine position|supine position|prone position|lithotomy position|left lateral position|right lateral position|Lloyd-Davies position|Trendelenburg position|reverse Trendelenburg position|semi-prone position|sitting position"),
an=L("general anesthesia|general anesthesia|spinal anesthesia|epidural anesthesia|local anesthesia|GA|SA|sedation|regional block|combined spinal epidural anesthesia"),
inc=L("midline incision|upper midline incision|lower midline incision|Pfannenstiel incision|McBurney incision|Lanz incision|Kocher incision|right subcostal incision|left subcostal incision|chevron incision|rooftop incision|collar incision|transverse skin crease incision|inguinal incision|elliptical incision|paramedian incision|linear incision|curvilinear incision"),
side=L("right|left|bilateral"),lr=L("right|left"),
op=L("laparoscopic cholecystectomy|open cholecystectomy|laparoscopic appendicectomy|open appendicectomy|right hemicolectomy|left hemicolectomy|extended right hemicolectomy|sigmoid colectomy|total colectomy|anterior resection|low anterior resection|abdominoperineal resection|total gastrectomy|distal gastrectomy|subtotal gastrectomy|Whipple procedure|distal pancreatectomy|splenectomy|total thyroidectomy|hemithyroidectomy|modified radical mastectomy|breast conserving surgery|wide local excision|axillary clearance|sentinel lymph node biopsy|hernioplasty|laparoscopic hernioplasty|umbilical hernia repair|incisional hernia repair|haemorrhoidectomy|stapler haemorrhoidopexy|lateral sphincterotomy|fistulectomy|fistulotomy|incision and drainage|debridement|split skin grafting|below knee amputation|above knee amputation|exploratory laparotomy|adhesiolysis|ileostomy|colostomy closure|feeding jejunostomy|radical nephrectomy|partial nephrectomy|radical cystectomy|radical prostatectomy|TURP|TURBT|PCNL|URSL|DJ stenting|orchidopexy|circumcision|varicocelectomy|total abdominal hysterectomy|total laparoscopic hysterectomy|LSCS|myomectomy|ovarian cystectomy|salpingectomy|ORIF|CRIF|total knee replacement|total hip replacement|arthroscopy|tonsillectomy|septoplasty|FESS|mastoidectomy|tympanoplasty|tracheostomy|craniotomy|burr hole|VP shunt|laminectomy|CABG|cytoreductive surgery|peritonectomy|omentectomy|CRS|CRS and HIPEC|HIPEC|D lap|diagnostic laparoscopy|staging laparoscopy|lap chole|MRM|TLH|TAH BSO|TEP|TAPP|IPOM|LAR|APR"),
dx=L("cholelithiasis|acute cholecystitis|chronic cholecystitis|acute appendicitis|perforated appendix|appendicular abscess|inguinal hernia|umbilical hernia|incisional hernia|carcinoma breast|carcinoma stomach|carcinoma colon|carcinoma rectum|carcinoma ovary|carcinoma cervix|carcinoma endometrium|carcinoma bladder|carcinoma prostate|carcinoma thyroid|pseudomyxoma peritonei|peritoneal carcinomatosis|gastric outlet obstruction|intestinal obstruction|hollow viscus perforation|duodenal ulcer perforation|obstructive jaundice|choledocholithiasis|acute pancreatitis|liver abscess|renal calculus|ureteric calculus|BPH|LUTS|urinary tract infection|UTI|haemorrhoids|fistula in ano|fissure in ano|pilonidal sinus|diabetic foot|cellulitis|fibroid uterus|ovarian cyst|multinodular goitre|fibroadenoma|fracture femur|fracture neck of femur|osteoarthritis knee|GIST|HCC|RCC|DVT|hypertension|type 2 diabetes mellitus|hypothyroidism|bronchial asthma|COPD|CAD|CKD"),
sym=L("pain abdomen|right upper quadrant pain|right iliac fossa pain|epigastric pain|loin pain|lower abdominal pain|abdominal distension|vomiting|nausea|fever|chills and rigors|loss of appetite|loss of weight|constipation|loose stools|bleeding per rectum|black stools|burning micturition|increased frequency of micturition|poor stream|haematuria|LUTS|dysphagia|jaundice|itching|cough|breathlessness|chest pain|palpitations|giddiness|headache|swelling in the neck|lump in the breast|nipple discharge|discharging sinus|groin swelling|leg swelling|low backache|knee pain|bleeding per vaginum|white discharge|irregular periods"),
scan=L("PET CT|PET CT|CT scan|CECT abdomen|CECT abdomen and pelvis|CECT chest|NCCT KUB|MRI pelvis|MRI brain|MRCP|ultrasound abdomen|USG abdomen|USG neck|X-ray chest|chest X-ray|2D echo|UGI endoscopy|UGIE|colonoscopy|mammography|FNAC|biopsy|bone scan|HRCT chest|X-ray KUB|uroflowmetry|TRUS"),
find=L("no residual disease|no evidence of recurrence|no metastasis|multiple gallstones|a distended gallbladder|a bulky uterus|enlarged lymph nodes|mild ascites|gross ascites|omental thickening|omental caking|peritoneal deposits|multiple liver lesions|a hypodense lesion|a heterogeneously enhancing mass|bilateral hydronephrosis|left hydronephrosis|dilated bowel loops|free air under the diaphragm|a collection in the pelvis|wall thickening of the sigmoid colon|a growth in the ascending colon|a growth in the rectum|bulky pancreatic head|a dilated CBD|a normal study|FDG avid lesion|no abnormal uptake"),
organ=L("gallbladder|liver|spleen|stomach|duodenum|jejunum|ileum|caecum|appendix|ascending colon|transverse colon|descending colon|sigmoid colon|rectum|omentum|pancreas|right kidney|left kidney|urinary bladder|uterus|both ovaries|left ovary|right ovary|peritoneum|diaphragm|mesentery|thyroid"),
state=L("healthy|normal|inflamed|oedematous|gangrenous|adherent|distended|mobilised|preserved|identified|bulky|densely adherent to the surrounding structures|free of disease|friable"),
struct=L("cystic duct|cystic artery|common bile duct|inferior mesenteric artery|inferior mesenteric vein|ileocolic pedicle|right gastroepiploic vessels|left gastric artery|splenic artery|splenic vein|gonadal vessels|left ureter|right ureter|uterine artery|round ligament|infundibulopelvic ligament|superior thyroid artery|recurrent laryngeal nerve|parathyroid glands|axillary vein|long thoracic nerve|thoracodorsal nerve|long saphenous vein|hernial sac|spermatic cord|middle colic artery|portal vein|IVC|SMA|SMV|CBD|IMA"),
drain=L("Romovac drain|abdominal drain|pelvic drain|subhepatic drain|corrugated drain|suction drain|chest tube|Ryle's tube|nasogastric tube|Foley catheter|NG tube|ICD|DJ stent|drain"),
tool=L("Harmonic|LigaSure|Thunderbeat|bipolar cautery|monopolar cautery|diathermy|stapler|linear stapler|circular stapler|endo stapler|clips|Hem-o-lok clips|cautery|bulldog clamp|Babcock forceps|Allis forceps|Veress needle|Hasson trocar|Bookwalter retractor|Omni retractor"),
comorb=L("HTN|T2DM|diabetes|hypertension|hypothyroidism|asthma|CAD|COPD|CKD|epilepsy|tuberculosis|TB|IHD|CVA|DVT"),
hosp=L("discharged|reviewed|admitted|operated|seen|re-admitted|referred"),
lab=lambda:pick([("haemoglobin","hemoglobin"),("H B","Hb"),("creatinine","creatinine"),("serum creatinine","serum creatinine"),("total bilirubin","total bilirubin"),("potassium","potassium"),("C E A","CEA"),("C A one twenty five","CA 125"),("C A nineteen nine","CA 19-9"),("I N R","INR"),("T S H","TSH"),("H B A one C","HbA1c"),("P S A","PSA"),("E S R","ESR"),("C R P","CRP")]))
TEMPL=[t.strip() for t in """
Patient placed in {pos} under {an}<.>
The patient was placed in {pos}<,> under {an}<.>
Under {an}<,> patient in {pos}<,> parts painted and draped<.>
Under strict aseptic precautions<,> parts painted and draped<.>
Parts painted and draped<.>
Part preparation done with Betadine<.>
Time out done<.>
Foley catheter inserted<.>
WHO checklist completed<.>
{inc} made<.>
A {inc} was made and deepened in layers<.>
{inc} taken<,> abdomen opened in layers<.>
A {mm} umbilical port was inserted<.>
{mm} epigastric port and two {mm} working ports were placed under vision<.>
Pneumoperitoneum created with Veress needle<.>
Pneumoperitoneum created<,> pressure maintained at {n} mmHg<.>
Camera port placed at the umbilicus<.>
Diagnostic laparoscopy showed {find}<.>
D lap done<,> showed {find}<.>
D lap done<,> planned for CRS and HIPEC<.>
D lap and biopsy done outside<.>
D lap done in {date}<.>
Posted for D lap<.>
Planned for {op}<.>
Planned for {op} on {date}<.>
Patient underwent {op} in {date}<.>
Underwent {op} on {date}<.>
Operated in {date}<.>
{hosp} on {date}<.>
{hosp} in {date}<.>
Date of surgery {date}<.>
Date of admission {date}<.>
Date of discharge {date}<.>
Next review in {date}<.>
Review on {date}<.>
Review after {days}<.>
Review with {scan} report<.>
{scan} done outside<.>
{scan} done outside shows {find}<.>
{scan} done in {date} shows {find}<.>
{scan} showed {find}<.>
{scan} shows {find}<.>
{scan} done on {date}<,> showed {find}<.>
Advised {scan}<.>
Advised {scan}<,> {lab} and {lab}<.>
{scan} was normal<.>
{organ} was {state}<.>
{organ} was {state}<,> {organ} was {state}<.>
{organ} appeared {state}<.>
Rest of the {organ} was normal<.>
No free fluid<.>
Minimal free fluid in the pelvis<.>
Calot's triangle dissected<.>
Critical view of safety achieved<.>
{struct} identified and preserved<.>
{struct} identified<,> clipped and divided<.>
{struct} ligated with {suture} and divided<.>
{struct} and {struct} identified<,> ligated and divided<.>
{struct} divided with {tool}<.>
{organ} mobilised using {tool}<.>
{organ} dissected off the {organ} with {tool}<.>
Lymph node dissection done<.>
{side} pelvic lymph node dissection done<.>
Specimen removed in an endobag<.>
Specimen sent for histopathology<.>
Specimen sent for HPE<.>
Frozen section showed clear margins<.>
Anastomosis done with {suture}<.>
Side to side stapled anastomosis done<.>
End to end anastomosis done with circular stapler<.>
Air leak test was negative<.>
Rectus sheath closed with {suture}<,> skin closed with {suture}<.>
Rectus sheath closed with {suture}<.>
Skin closed with {suture}<.>
Skin closed with staplers<.>
Skin stapled<.>
Port sites closed with {suture}<.>
Subcutaneous tissue closed with {suture}<.>
Uterus closed in two layers with {suture}<.>
Mesh placed and fixed with {suture}<.>
{size} polypropylene mesh placed and fixed with {suture}<.>
{drain} placed and fixed with {suture}<.>
{fr} {drain} placed<.>
{drain} placed in the pelvis<.>
{drain} removed on POD {n}<.>
Hemostasis achieved<,> wound closed in layers<.>
Hemostasis secured<.>
Blood loss was about {ml}<.>
Blood loss {ml}<.>
Estimated blood loss {ml}<,> {n} units PRBC transfused<.>
Counts correct<.>
Sterile dressing applied<.>
Procedure uneventful<.>
Postoperative period uneventful<.>
Post-operative period was uneventful<.>
Patient tolerated the procedure well<.>
Patient extubated and shifted to recovery<.>
Shifted to ICU for monitoring<.>
Shifted to ward in stable condition<.>
PCI was {pci}<.>
PCI score {pci}<,> CC zero resection achieved<.>
CRS completed<,> HIPEC given with {drug} for {mins} minutes at {temp} degrees<.>
HIPEC with {drug} given for {mins} minutes<.>
Planned for CRS and HIPEC<.>
CRS and HIPEC done in {date}<.>
CRS followed by HIPEC done<.>
Mass measuring {size} in the {lr} lobe of the liver<.>
A {size} mass was seen in the {organ}<.>
{size} lesion in the {organ}<.>
Swelling measuring {size} in the {lr} breast<.>
Stone measuring {mm} in the {lr} kidney<.>
{age} year old male with {dx}<.>
{age} year old female with {sym} for {span}<.>
{age} year old lady<,> known case of {dx}<,> presented with {sym}<.>
{age} year old gentleman with complaints of {sym} since {span}<.>
Presented with {sym} for {span}<.>
Presented with LUTS<,> D lap done<,> planned for CRS and HIPEC<.>
Presented with LUTS for {span}<.>
History of LUTS for {span}<.>
Complaints of LUTS since {span}<.>
Complaints of {sym} for {span}<.>
Complaints of {sym} and {sym}<.>
Came with complaints of {sym}<,> {sym} and {sym}<.>
No history of {sym}<,> {sym} or {sym}<.>
No LUTS<.>
No complaints<.>
Known case of {comorb}<,> on {drug} {dose} {freq}<.>
Known case of {comorb} and {comorb}<.>
K C O {comorb}<,> on regular medication<.>
Not a known case of {comorb} or {comorb}<.>
Past history of {op} in {date}<.>
Family history not significant<.>
No drug allergies<.>
Allergic to {drug}<.>
Diagnosis {dx}<.>
Diagnosis {dx}<,> status post {op}<.>
Provisional diagnosis {dx}<.>
On examination<,> abdomen soft<,> non tender<.>
On examination tenderness in the right iliac fossa<.>
Per rectal examination normal<.>
P R normal<.>
P A soft<,> non tender<.>
Bowel sounds present<.>
BP {bp}<,> pulse {pulse} per minute<.>
BP {bp} mmHg<.>
Pulse {pulse}<,> SpO2 {pct}%<.>
Vitals stable<.>
Afebrile<.>
{lab} {hb}<.>
{lab} was {hb}<,> {lab} {cr}<.>
Injection {drug} {dose} IV {freq}<.>
Injection {drug} {dose} IV stat<.>
Injection {drug} {dose} IV {freq} for {days}<.>
Injection {drug} {dose} IV {freq}<,> injection {drug} {dose} IV {freq}<.>
Injection {drug} {dose} IM stat<.>
Tablet {drug} {dose} {freq}<.>
Tablet {drug} {dose} {freq} for {days}<.>
Tablet {drug} {freq} for {days}<,> tablet {drug} {freq}<.>
Capsule {drug} {dose} {freq} for {days}<.>
Syrup {drug} {n} ml {freq}<.>
Started on {drug} and {drug}<.>
Started on {drug} {dose} {freq}<.>
Continue {drug} {dose} {freq}<.>
Stop {drug} {days} before surgery<.>
Local infiltration with {drug}<.>
{drug} {dose}
{drug}
{drug} and {drug}
Advised {op}<.>
Advised admission<.>
Advised plenty of oral fluids<.>
Advised soft diet<.>
Advised early ambulation<.>
Nil by mouth<.>
NBM till further orders<.>
IV fluids {ml} per hour<.>
Monitor vitals hourly<.>
Strict input output chart<.>
Start sips of water after {n} hours<.>
Suture removal after {days}<.>
Daily dressing<.>
Consent taken<.>
High risk consent taken<.>
Prognosis explained to the relatives<.>
Case discussed in tumour board<.>
Received {n} cycles of NACT<,> last cycle in {date}<.>
Completed CTRT in {date}<.>
Received {n} cycles of {drug} and {drug}<.>
HPE showed moderately differentiated adenocarcinoma<.>
HPE report awaited<.>
IHC positive for ER and PR<,> HER2 negative<.>
Sigmoid colon was healthy<.>
Growth in the sigmoid colon<.>
Transverse colon and descending colon normal<.>
Growth in the ascending colon<,> right hemicolectomy done<.>
Surgeon<:> Dr Kumar
Findings<:> {organ} was {state}
Diagnosis<:> {dx}
Procedure<:> {op}
Procedure done<,> {op}<.>
Complications nil<.>
Drain output {ml}<.>
Urine output {ml}<.>
{lr} inguinal hernia<,> {lr} side open hernioplasty done<.>
{lr} {op} done under {an}<.>
{op} was done<.>
{op} was done under {an} on {date}<.>
{op}
{dx}
{scan}
{sym}
{struct}
{date}
in {date}
since {date}
{size}
{suture}
{an}
{pos}
done outside
done outside in {date}
planned for
shows {find}
showed {find}<.>
with {dx}
no residual disease<.>
once daily
twice daily<.>
thrice daily for {days}
""".strip().split("\n")]
CMD=[("comma","{comma}")]*5+[("full stop","{full stop}")]*7+[("new line","{new line}")]*4+[("next line","{next line}")]*2+[("new paragraph","{new paragraph}")]*2+[("next point","{next point}")]*3+[("next section","{next section}")]*5+[("previous section","{previous section}")]*2+[("delete that","{delete that}")]*4+[("open bracket","{open bracket}")]*2+[("close bracket","{close bracket}")]*2+[("question mark","{question mark}")]*2+[("colon sign","{colon sign}")]*2+[("hyphen","{hyphen}")]*1+[("slash","{slash}")]*1+[("stop dictation","{stop dictation}")]*2+[("semicolon","{semicolon}")]
HEAD="diagnosis|history|complaints|advice|procedure|surgeon|anesthesia|position|incision|findings|steps|blood loss|drains|closure|complications|post-op orders|examination|investigations|allergies|past history|chief complaints|treatment|plan|follow up".split("|")
WORD={"LUTS":"luts","HIPEC":"high peck","TURP":"turp","FESS":"fess","TAPP":"tap","TEP":"tep","IPOM":"i pom","BIRADS":"by rads","TIRADS":"tie rads","PIRADS":"pie rads","GIST":"gist","SICU":"sick you","NICU":"nick you","ECOG":"e cog","LASIK":"lay sick","TRUS":"truss","PRBC":None,"NACT":None}
US={"haemorrh":"hemorrh","haemat":"hemat","oedemat":"edemat","tumour":"tumor","goitre":"goiter","caecum":"cecum","mobilised":"mobilized","appendicectomy":"appendectomy"}
def written(t):
    for a,b in US.items(): t=t.replace(a,b).replace(a.capitalize(),b.capitalize())
    return t
# Spoken text: short forms become letters. "^" marks a letter so that it is read as its name.
def letters(w): return " ".join("^"+c for c in w)
def speak(t):
    def f(m):
        w=m[0]
        if w in WORD and WORD[w] and R.random()<.8: return WORD[w]
        return letters(w)
    t=t.replace("mmHg","M M H G").replace("SpO2","S P O two").replace("%"," percent").replace("HER2","her two").replace("HbA1c","H B A one C")
    t=re.sub(r"(^|[.,] )A (?=[a-z])",r"\1a ",t)
    return re.sub(r"\b[A-Z]{2,6}\b|\b[A-Z]\b(?!')",f,t)
def make(t):
    sp=[];wr=[]
    for p in re.split(r"(\{\w+\}|<.>)",t):
        if not p: continue
        if p[0]=="{" and p[1:-1] in S: a,b=S[p[1:-1]](); b=b or a; sp.append(a); wr.append(b)
        elif p=="<,>":
            k=R.random(); sp.append(", comma, " if k<.75 else ", "); wr.append(" {comma} " if k<.75 else ", ")
        elif p=="<.>":
            k=R.random(); sp.append(", full stop" if k<.72 else "."); wr.append(" {full stop}" if k<.72 else ".")
        elif p=="<:>": sp.append(" colon sign "); wr.append(" {colon sign} ")
        else: sp.append(p); wr.append(p)
    s=re.sub(r"\s+"," ","".join(sp)).strip(); w=re.sub(r"\s+"," ","".join(wr)).strip(); w=re.sub(r"\} (\w)",lambda m:"} "+m[1],w); w=w[0].upper()+w[1:] if not re.match(r"(done|planned|shows|showed|with|no|once|twice|thrice|in|since) ",t) else w
    return speak(s),written(w)
if __name__=="__main__":
    N=int(sys.argv[1]); out=[]; seen=set()
    test={re.sub(r"[^a-z0-9]","",x[1].lower()) for x in json.load(open("sfp.json"))+json.load(open("sfn.json"))+json.load(open("sfh.json"))+json.load(open("sfy.json"))}
    weight=[3 if re.search(r"date|LUTS|D lap|CRS|HIPEC|scan",t) else 2 if re.search(r"drug|suture|size|mm\b",t) else 1 for t in TEMPL]
    while len(out)<N*.62:
        t=R.choices(TEMPL,weight)[0]; s,w=make(t)
        if R.random()<.10: c=pick(CMD); s+=", "+c[0]; w=re.sub(r"[.]$","",w)+" "+c[1]
        k=re.sub(r"[^a-z0-9]","",s.lower())
        if k in seen or k in test or len(s.split())>30: continue
        seen.add(k); out.append((s,w))
    for _ in range(int(N*.07)): c=pick(CMD); out.append(c)
    for _ in range(int(N*.04)): h=pick(HEAD); out.append((pick(["go to ","go to ","go to the "])+h,"Go to "+h))
    csv.field_size_limit(10**9); T=[]
    for r in csv.DictReader(open(glob.glob("../data/mts/mtsamples.csv")[0],newline="",encoding="utf8")):
        k=(r.get("medical_specialty") or ""); w=3 if "Surgery" in k or "Urology" in k or "Gyn" in k or "Ortho" in k else 1
        for x in re.split(r"(?<=[a-z]{2}[.])\s*,?\s*",r.get("transcription") or ""):
            x=re.sub(r"^[^a-zA-Z]*(?:[A-Z ]{4,}:?,?\s*)*","",x).strip()
            if 5<=len(x.split())<=20 and re.fullmatch(r"[A-Za-z ,'-]+[.]",x) and not re.search(r"\b[A-Z]{2,}\b",x) and x[0].isupper(): T+=[x]*w
    print("report sentences",len(set(T))); R.shuffle(T)
    for x in T:
        if len(out)>=N: break
        k=re.sub(r"[^a-z0-9]","",x.lower())
        if k in seen: continue
        seen.add(k); q=R.random(); s,w=x[:-1],x[:-1]
        if q<.8: s=re.sub(r",\s*"," , comma, ",s); w=re.sub(r",\s*"," {comma} ",w)
        if q<.85: s+=", full stop"; w+=" {full stop}"
        else: s+="."; w+="."
        out.append((s.replace("-"," "),w))
    R.shuffle(out); json.dump(out,open("tr/syn.json","w")); print(len(out)); 
    for s,w in out[:26]: print(s,"  =>  ",w)
