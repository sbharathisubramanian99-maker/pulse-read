import sys,json,random,re,numpy as np,time; sys.path.insert(0,"."); from vind import unflap,speak as ind
part=int(sys.argv[1]); exec(open("vtest.py").read().split('if __name__')[0]); T0=time.time()
LET=dict(A="ˈeɪ",B="bˈiː",C="sˈiː",D="dˈiː",E="ˈiː",F="ˈɛf",G="dʒˈiː",H="ˈeɪtʃ",I="ˈaɪ",J="dʒˈeɪ",K="kˈeɪ",L="ˈɛl",M="ˈɛm",N="ˈɛn",O="ˈoʊ",P="pˈiː",Q="kjˈuː",R="ˈɑːɹ",S="ˈɛs",T="tˈiː",U="jˈuː",V="vˈiː",W="dˈʌbəljuː",X="ˈɛks",Y="wˈaɪ",Z="zˈɛd")
A=json.load(open("tr/syn2.json"))[1::4][part%2::2]; R=random.Random(200+part)
P=[re.split(r"(\^[A-Z])",s) for s,_,_ in A]; U=sorted({c.strip() for p in P for c in p if c.strip(" ,.") and c[0]!="^"})
G={l:dict(zip(U,ipa(U,l))) for l in ("en-gb","en-us")}
def indian(p): # sounds that many Indian speakers use
    def r(a,b,q):
        nonlocal p
        if R.random()<q: p=p.replace(a,b)
    r("θ","t",.7); r("ð","d",.75); k=R.random()
    if k<.18: p=p.replace("w","v")
    elif k<.36: p=re.sub("v(?=[aeiouɪɛæɒʌəɑɔʊɜ])","w",p)
    r("əʊ","oʊ",.6); r("eɪ","eː",.25); r("oʊ","oː",.25); r("ɜː","ɛɹ",.2); r("z","s",.12); r("ʒ","dʒ",.4); r("ɹ","ɾ",.2); r("ə","ɐ",.2); r("æ","ɛ",.12); r("ɒ","ɔ",.3); r("ˈ","",.12); return p
class V1(Voice):
    def say(s,p,sid,speed=1.,noise=.667,w=.8):
        ids=[1,0]
        for ch in unicodedata.normalize("NFD",p):
            for i in s.map.get(ch,[]): ids+=[i,0]
        ids.append(2); return s.m.run(None,{"input":np.array([ids],"int64"),"input_lengths":np.array([len(ids)],"int64"),"scales":np.array([noise,1/speed,w],"float32")})[0].reshape(-1)
V={k:Voice(r) for k,r in dict(a="vits-piper-en_US-arctic-medium",v="vits-piper-en_GB-vctk-medium",l="vits-piper-en_US-libritts_r-medium").items()}
IN={"te1":("te","dl-te_IN-venkatesh-medium"),"te2":("te","dl-te_IN-padmavathi-medium"),"ne1":("ne","dl-ne_NP-chitwan-medium/vits-piper-ne_NP-chitwan-medium"),"ur1":("ur","dl-ur_PK-fasih-medium/vits-piper-ur_PK-fasih-medium")}; V.update({k:V1(d) for k,(_,d) in IN.items()}); IX=[re.compile(".")]
out=open(f"tr/syn2-{part}.i16","wb"); J=[]; at=0
for (s,w,kd),p in zip(A,P):
    k=R.random(); own=k<.36
    if own: m,sid=R.choices(["te1","te2","ne1","ur1"],[13,7,8,8])[0],0
    else: k=(k-.36)/.64; m,sid=("a",R.choice([3,12,13,15,17])) if k<.45 else ("v",R.choice([26,87,92])) if k<.62 else ("a",R.randrange(18)) if k<.70 else ("v",R.randrange(109)) if k<.8 else ("l",R.randrange(904))
    g=G["en-us" if R.random()<.25 else "en-gb"]; q=""
    for c in p:
        if not c.strip(): continue
        if c[0]=="^" and len(c)==2: q+=" "+LET[c[1]]
        elif c.strip(" ,."): z=unflap(G["en-us"][c.strip()],G["en-gb"][c.strip()]) if own else g[c.strip()]; q+=(", " if c.lstrip().startswith(",") and not z.startswith(",") else " ")+z
        else: q+=c
    q=q.strip()
    if own: q=ind(q,IN[m][0],R)
    elif R.random()<.65: q=indian(q)
    x=V[m].say(q,sid,speed=R.uniform(.82,1.15),noise=R.uniform(.5,.8),w=R.uniform(.6,.95)); x=soxr.resample(x,V[m].rate,16000)
    n=len(x)//480
    if n<8: continue
    e=np.sqrt((x[:n*480].reshape(n,480)**2).mean(1)); on=np.where(e>e.max()*.02)[0]; x=x[max(0,(on[0]-6)*480):min(len(x),(on[-1]+7)*480)]; y=np.clip(x/max(np.abs(x).max(),1e-3)*.7*32767,-32767,32767).astype("int16"); out.write(y.tobytes())
    J.append(dict(at=at,n=len(y),text=w,sp=m+str(sid),kind=kd,ctx=s,src="syn")); at+=len(y)
out.close(); json.dump(J,open(f"tr/syn2-{part}.json","w")); print(part,len(J),"clips %.2f h in %.0f s"%(at/16000/3600,time.time()-T0),flush=True)
