# many more short op note lines made from the templates: doses, sizes, dates, sutures, short forms, commands
import sys,json,re,random; sys.argv=["gen.py"]; exec(open("gen.py").read().split('if __name__')[0]); R=random.Random(123); globals()["pick"]=R.choice
test={re.sub(r"[^a-z0-9]","",x[1].lower()) for f in("sfp","sfn","sfh","sfy") for x in json.load(open(f+".json"))}|{re.sub(r"[^a-z0-9]","",x[0].lower()) for x in json.load(open("klines.json"))}
o=[]; 
while len(o)<int(30000):
    s,w=make(R.choice(TEMPL))
    if R.random()<.15: w=re.sub(r"[.]$","",w)+" "+pick(CMD)[1]
    if re.sub(r"[^a-z0-9]","",w.lower()) not in test: o.append(w)
for h in HEAD: o+=["Go to "+h]*12
for c in CMD: o+=[c[1]]*10
MO=MONTHS
for _ in range(2500): d=date(); o.append(R.choice(["","","Done on ","On ","Dated ","Admitted on ","Discharged on ","Operated on ","Review on ","Surgery done in ","since "])+d[1]+R.choice([""," {full stop}"," {comma}","."]))
open("lm/tpl.txt","w").write("\n".join(o)); print(len(o),o[:6])
