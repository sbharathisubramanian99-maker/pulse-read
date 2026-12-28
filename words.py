import json,re,sys
v=json.load(open("voc.json")); low,cap,docs=v["low"],v["cap"],v["docs"]
E=set()
import glob
for f in glob.glob("scowl/package/*-words-*.json"):
    k,_,n=f.split("/")[-1][:-5].rsplit("-",2)
    if k in("english","british","american") and int(n)<=50:
        for w in json.load(open(f)):
            if re.fullmatch(r"[A-Za-z]{2,}",w): E.add(w.lower())
js=open("/home/user/pulse-read/js/terms.js").read(); T={x.lower() for x in re.findall(r"[A-Za-z]{2,}"," ".join(js.split("`")[1::2]))}
cm=open("/home/user/pulse-read/js/commands.js").read(); T|={x.lower() for x in re.findall(r"[A-Za-z]{2,}",cm[cm.index("const KEEP"):cm.index("'.split(")])}|{x for a in re.findall(r"(\w+): '(\w+)'",cm[cm.index("const UK"):cm.index("const SUTURE")]) for x in a}
NOT=set("creatinine potassium glucose sodium oxygen calcium water cholesterol iron lead magnesium fiber iodine titanium guaiac diamond gadolinium barium lipase ethanol argon folate caffeine phosphorus glucosamine latex technetium silver povidone indigo thrombin nicotine acetate ammonia tuberculin thallium prothrombin collagen methacrylate creatine talc phenol zinc selenium formalin holmium plasminogen thyroglobulin prolactin platinum sorbitol methylmethacrylate lactate lutein cobalt silicon mercury fibrinogen tartrate lactose gold copper amylase cocaine heroin aldosterone testosterone tetrofosmin".split())
KEEP=set("aspirin insulin morphine penicillin heparin codeine cortisone valium quinine atropine adrenalin adrenaline digitalis methadone thalidomide paracetamol warfarin ibuprofen lithium dopamine barbiturate laudanum chloroform ether".split())
drug=lambda w: w not in NOT and (w not in E or w in KEEP)
IN={w for w in v["IN"] if drug(w)}; BN={w for w in v["BN"] if len(w)>4 and w not in E and low.get(w,0)<=cap.get(w,0)}|{"coumadin","phenergan","valium","procardia","sulfamylon","lasix","zofran"}
# Names used in India that the US list does not have, and common Indian brands
IND=set("""insulin paracetamol adrenaline noradrenaline lignocaine frusemide salbutamol cefixime cefpodoxime cefoperazone sulbactam tazobactam piperacillin cefotaxime ceftriaxone amoxycillin clavulanic ornidazole tinidazole amikacin teicoplanin colistin faropenem rabeprazole drotaverine hyoscine dicyclomine aceclofenac etoricoxib nimesulide pheniramine glycopyrrolate neostigmine thiopentone suxamethonium vecuronium rocuronium atracurium cisatracurium sevoflurane isoflurane desflurane halothane dexmedetomidine pentazocine buprenorphine tapentadol misoprostol carboprost oxytocin methylergometrine mifepristone tranexamic ethamsylate dalteparin fondaparinux clindamycin linezolid levofloxacin ofloxacin ciprofloxacin moxifloxacin doxycycline azithromycin rifampicin isoniazid pyrazinamide ethambutol metformin glimepiride vildagliptin teneligliptin sitagliptin dapagliflozin telmisartan amlodipine cilnidipine olmesartan ramipril enalapril atorvastatin rosuvastatin clopidogrel ecosprin thyroxine prednisolone dexamethasone hydrocortisone methylprednisolone deriphyllin levocetirizine montelukast domperidone mannitol ketorolac diclofenac tramadol fentanyl propofol ketamine midazolam bupivacaine ropivacaine hyaluronidase vasopressin
augmentin taxim monocef zocef magnex zosyn tazact meronem metrogyl flagyl pantop pantocid pan rantac aciloc emeset perinorm dolo calpol crocin voveran dynapar combiflam zerodol ultracet tramazac betadine clexane pause ethamsylate methergine pitocin syntocinon avil efcorlin decadron wysolone lasix aldactone telma amlong stamlo glycomet januvia galvus thyronorm eltroxin ecosprin clopilet storvas rosuvas clavam moxikind cefolac taxim-o zifi oflox ciplox levoflox azithral azee doxy linid targocid buscopan cyclopam drotin meftal spas sucrafil gelusil digene lactogen cremaffin dulcolax duphalac neurobion becosules shelcal orofer autrin livogen supradyn limcee zincovit nexpro razo rablet omez ocid""".replace("-"," ").split())-{"pause","pan","spas","doxy","o"}
drugs=sorted(IN|BN|IND); ds=set(drugs)
med={w for w,c in docs.items() if c>=2 and len(w)>1 and re.fullmatch(r"[a-z]+",w)}
uk=lambda w:[re.sub(a,b,w) for a,b in ((r"anesth","anaesth"),(r"^hem(?=[ao])","haem"),(r"edema","oedema"),(r"^cec","caec"),(r"esoph","oesoph"),(r"tumor","tumour"),(r"emia\b","aemia"),(r"rrhea","rrhoea"),(r"^orthoped","orthopaed"),(r"^pediatr","paediatr"),(r"^gynec","gynaec"),(r"ectomy$","ectomies"),(r"iz(e[ds]?|ing|ation)$",r"is\1"),(r"^estr","oestr"),(r"^fec","faec"),(r"liter","litre"),(r"meter\b","metre"),(r"appendectomy","appendicectomy")) if re.search(a,w)]
U="mm cm ml mg kg mcg iv im sc od bd tds qid hs sos pod bp pr spo ga sa la icu ot opd hb wbc rbc rs cvs cns lscs tah bso psa usg cect ncct hrct mrcp ercp fnac ihc gist crc hcc tace turp turbt pcnl ursl dj orif crif tkr thr cabg ptca iol npo ett lma cbd gb ivc sma ima pv pa ap lat rt lt ho co ie eg th nd st rd pm am hrs min mins hr yrs yr yo cc iu mmhg meq dl db ph pcr pt ptt aptt inr crp esr lft rft kft hba hbsag hcv hiv vdrl abg ecg eeg emg echo tee tte ef lvef lv rv la ra pet ct mri nil mesh ryles romovac foleys".split()
known=(E|med|T|set(U)); known|={x for w in list(known) for x in uk(w)}; known-=ds
# Words that are common in medical reports are protected more strongly than words that are merely real.
OPS="mop mops swab swabs gauze pus theatre diathermy harmonic cautery chole scopy ryles foleys romovac port ports lap laps pads pack packs clip clips loop loops stay stays towel towels lumen glove gloves hook spatula".split()
common={w for w,c in docs.items() if c>=5 and len(w)>1 and re.fullmatch(r"[a-z]+",w)}|{w for w in T if len(w)>3}|set(OPS)|set(U); common|={x for w in list(common) for x in uk(w)}; common-=ds; known|=common
USED=(set(open("used.txt").read().split())|IND)-NOT; ds|=USED; drugs=sorted(ds); known-=ds; common-=ds
SC=set()
for f in glob.glob("scowl/package/*-words-*.json"):
    k,_,n=f.split("/")[-1][:-5].rsplit("-",2)
    if k in("english","british","american") and int(n)<=35: SC|={w.lower() for w in json.load(open(f))}
MED={w for w in known if len(w)>4 and w not in SC and (w in docs or w in T or any(x in docs for x in [w.replace("ae","e"),w.replace("oe","e")]))}
rows=[common&MED,common-MED,(known-common)&MED,known-common-MED,USED,ds-USED]; print("medical words",len(rows[0]),"+",len(rows[2]),"| drugs in common use",len(USED),"others",len(rows[5]))
open("/home/user/pulse-read/model/words.txt","w").write("\n".join(" ".join(sorted(r)) for r in rows)+"\n"); print("common",len(common))
import os,gzip; b=open("/home/user/pulse-read/model/words.txt","rb").read(); print("known",len(known),"drugs",len(drugs),"KB",len(b)//1000,"zipped",len(gzip.compress(b))//1000)
print("check these are NOT drugs:",[w for w in "water apple milk mesh drain port silk suture liver".split() if w in ds],"| are drugs:",[w for w in "ceftriaxone lyrica augmentin pantoprazole levocad fentanyl adrenaline taxim heparin insulin aspirin".split() if w in ds])
