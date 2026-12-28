# Adds operative terms of all specialties and Indian brand names to the app's word list.
import re
P="/home/user/pulse-read/model/words.txt"; L=[l.split() for l in open(P).read().rstrip("\n").split("\n")]; assert len(L)==6
rd=lambda *f:sorted({w for x in f for w in open(f"more/{x}.txt").read().split()})
no=set("cysticduct portahepatis communited gastrograsper optive antecolon perop endogia".split()) # not proper words
plain=set("""abscess? ankle antibiotic? replaced contracted accessory sac shrunken spiral stump burst figure local negative mop proceed drill drilled composite contour circular linear anchored secured bur bulldog bulldogs biological interlock gouge mayo ryle
donor recipient meshed continuous diabetic epileptic greyish guarding inflamed? mattress pedal percussion pressure sloughing undermined viable? urgency frequency hesitancy cord accessory vacuum corpus para liquor? vault marginal clubbing colloids
banding blisters bluntly broaching burred buttress callus clamped clamping clipped conscious convulsions cough crush crushed delirium differentiated digit digital divided docked docking drilling drowsy dusting fashioned fatigue flimsy giddiness headache hem hollow
inferior inversion inverted irritable lethargy maggots matured microwave middle moderately numbness oriented poorly quadrilateral reinforced reinforcement retract retracted retracting ring sharply signet sludge spanning superior totally transitional walled weakness wheeze wiring
undermine undermining vomiting nausea stools mobilise testis? hindquarter stapling echelon harmonic vac kcl calcium magnesium potassium silver vitamin pause sodabicarb bicarbonate dexa radius? reduction? implant? bypass?""".split()); plain={w for w in plain if not w.endswith("?")}
low=lambda l:{w.lower() for w in l}; med=low(L[0])|low(L[2]); dr=low(L[4])|low(L[5])
T=[w for w in rd("gi","gyn","ortho","uro","head","neuroct","gen","tools","extra") if w not in low(L[0]) and w not in no and w not in plain and w not in dr]; up=[w for w in T if w in low(L[2])]
D=[w for w in rd("drugs","brands") if w not in dr and w not in plain and w not in no and w!="proctoclysis"]
T+=["proctoclysis"]; assert all(re.fullmatch("[a-z]+",w) for w in T+D), [w for w in T+D if not re.fullmatch("[a-z]+",w)]
L[0]=sorted(set(L[0])|set(T)); L[2]=[w for w in L[2] if w not in set(T)]; L[4]=sorted(set(L[4])|set(D)); open(P,"w").write("\n".join(" ".join(l) for l in L)+"\n")
print("moved up",len(up),"medical terms added",len(T)-len(up),"drug names added",len(D),"| now",[len(l) for l in L]); print("both a drug and a medical term:",*sorted((low(L[0])|low(L[2]))&(low(L[4])|low(L[5])))[:40])
