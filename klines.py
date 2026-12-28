# New test lines in new words (not from the training sentences), spoken by four Indian computer voices that are never used for training.
import json
C=" {comma} ";F=" {full stop}"
def w(t): return t.replace(", ",C).replace(" .",F)
L=[("fifty six year old gentleman came with lower urinary tract symptoms for four months, full stop","56 year old gentleman came with lower urinary tract symptoms for 4 months ."),
("ultrasound shows prostatomegaly, comma, post void residue eighty M L, full stop","Ultrasound shows prostatomegaly, post void residue 80 ml ."),
("cystoscopy done on twelfth November twenty twenty five, full stop","Cystoscopy done on 12th November 2025 ."),
("both lateral lobes enlarged, comma, bladder trabeculated, full stop","Both lateral lobes enlarged, bladder trabeculated ."),
("tablet tamsulosin zero point four milligram at bedtime for one month, full stop","Tablet tamsulosin 0.4 mg at bedtime for 1 month ."),
("lap chole was done in March twenty twenty four, full stop","Lap chole was done in March 2024 ."),
("dense adhesions between omentum and anterior abdominal wall, comma, released with harmonic scalpel, full stop","Dense adhesions between omentum and anterior abdominal wall, released with harmonic scalpel ."),
("gallbladder wall thickened, comma, multiple stones seen, full stop","Gallbladder wall thickened, multiple stones seen ."),
("cystic artery clipped and cut, full stop","Cystic artery clipped and cut ."),
("hemostasis confirmed, comma, sixteen French drain kept in the hepatorenal pouch, full stop","Hemostasis confirmed, 16 French drain kept in the hepatorenal pouch ."),
("skin sutured with three zero monocryl, full stop, new line","Skin sutured with 3-0 Monocryl . {new line}"),
("C E A was fourteen point two, comma, C A nineteen nine was normal, full stop","CEA was 14.2, CA 19-9 was normal ."),
("contrast C T of the chest and abdomen was done in January twenty twenty six, full stop","Contrast CT of the chest and abdomen was done in January 2026 ."),
("biopsy reported as mucinous adenocarcinoma, comma, signet ring cells present, full stop","Biopsy reported as mucinous adenocarcinoma, signet ring cells present ."),
("four cycles of chemotherapy given, comma, last one on third February twenty twenty six, full stop","4 cycles of chemotherapy given, last one on 3rd February 2026 ."),
("peritoneal cancer index was nine, full stop","Peritoneal cancer index was 9 ."),
("hipec given with mitomycin for ninety minutes, full stop","HIPEC given with mitomycin for 90 minutes ."),
("right and left hemidiaphragm stripped, comma, omentum removed, full stop","Right and left hemidiaphragm stripped, omentum removed ."),
("stapled colorectal anastomosis done, comma, loop ileostomy made, full stop","Stapled colorectal anastomosis done, loop ileostomy made ."),
("two units of packed cells given, full stop","2 units of packed cells given ."),
("injection meropenem one gram I V eight hourly for seven days, full stop","Injection meropenem 1 g IV 8 hourly for 7 days ."),
("injection enoxaparin forty milligram subcutaneous once daily, full stop","Injection enoxaparin 40 mg subcutaneous once daily ."),
("injection tranexamic acid one gram I V stat, full stop","Injection tranexamic acid 1 g IV stat ."),
("tablet apixaban five milligram twice daily, comma, to be continued for three months, full stop","Tablet apixaban 5 mg twice daily, to be continued for 3 months ."),
("swelling over the left side of the neck since two years, comma, gradually increasing, full stop","Swelling over the left side of the neck since 2 years, gradually increasing ."),
("moves with deglutition, comma, no retrosternal extension, full stop","Moves with deglutition, no retrosternal extension ."),
("F N A C Bethesda four, comma, T S H two point one, full stop","FNAC Bethesda 4, TSH 2.1 ."),
("left lobe six by four centimetre, comma, firm in consistency, full stop","Left lobe 6x4 cm, firm in consistency ."),
("recurrent laryngeal nerve seen on both sides and saved, full stop","Recurrent laryngeal nerve seen on both sides and saved ."),
("strap muscles approximated with three zero vicryl, full stop","Strap muscles approximated with 3-0 Vicryl ."),
("known diabetic on metformin five hundred milligram twice daily, full stop","Known diabetic on metformin 500 mg twice daily ."),
("no history of chest pain, comma, breathlessness or palpitations, full stop","No history of chest pain, breathlessness or palpitations ."),
("abdomen soft, comma, mild tenderness in the left hypochondrium, full stop","Abdomen soft, mild tenderness in the left hypochondrium ."),
("pet C T to be repeated after six weeks, full stop","PET CT to be repeated after 6 weeks ."),
("to come for suture removal on fourth January twenty twenty seven, full stop","To come for suture removal on 4th January 2027 ."),
("caesarean section done under spinal anesthesia, comma, healthy female baby delivered, full stop","Cesarean section done under spinal anesthesia, healthy female baby delivered ."),
("uterus closed with one zero vicryl, comma, both tubes and ovaries normal, full stop","Uterus closed with 1-0 Vicryl, both tubes and ovaries normal ."),
("open reduction and plating of the left tibia done, full stop","Open reduction and plating of the left tibia done ."),
("wound washed with saline, comma, vacuum dressing applied, full stop","Wound washed with saline, vacuum dressing applied ."),
("patient shifted to I C U on ventilator, full stop","Patient shifted to ICU on ventilator ."),
("next section","{next section}"),("go to complaints","Go to complaints"),("delete that","{delete that}"),("new line","{new line}"),("full stop","{full stop}"),("comma","{comma}"),("next point","{next point}"),("open bracket","{open bracket}"),("go to advice","Go to advice"),("stop dictation","{stop dictation}")]
L=[(a,w(b)) for a,b in L]
if __name__=="__main__":
    exec(open("vtest.py").read().split("class Voice")[0]); B0=B
    lex={l.split(" ")[0].lower() for l in open("lex2.txt")}; tk={l.rsplit(" ",1)[0] for l in open("../models/kokoro-int8-multi-lang-v1_0/tokens.txt")}; import re
    new=sorted({x for a,_ in L for x in re.findall(r"[A-Za-z']+",a) if x.lower() not in lex and len(x)>1}); print("words to teach the voices:",new)
    p=B0["en-gb"].phonemize(new,strip=True) if new else []; open("lex3.txt","w").write(open("lex2.txt").read().rstrip("\n")+"\n"+"".join(f"{w.lower()} {' '.join(c for c in q if c in tk)}\n" for w,q in zip(new,p))); json.dump(L,open("klines.json","w")); print(len(L),"lines",list(zip(new,p))[:8])
