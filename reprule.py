import json,sys,re
SRC={"tune":"real","drug":"drug","exam":"real"}; refs={n:json.load(open(f"ev/{n}.json")) for n in ("real","drug")}; KL=json.load(open("klines.json"))
def ref(n,r): return KL[int(r["k"].split("-")[2])][1] if n=="kl" else refs[SRC[n]][int(r["k"])]
def score(b,w=30): return b[1]+w*b[2]
def rule(r,minlen=8,dn=.125,dd=.085,per=1.35,mg=3,cap=99):
    h=r["heard"]
    if len(h)<minlen or not r["best"]: return None
    B=sorted(r["best"],key=score); a=B[0]
    if a[1]>min(cap,per*len(h)) or a[2]>(dd if a[3]==3 else dn): return None
    if len(B)>1 and score(B[1])-score(a)<mg: return None
    return a
norm=lambda t:re.sub("[^a-z ]"," ",t.lower()).replace("anaesth","anesth").replace("haem","hem").replace("oedema","edema")
if __name__=="__main__":
    kw=dict(x.split("=") for x in sys.argv[1:] if "=" in x); show=kw.pop("show","1"); kw={k:float(v) for k,v in kw.items()}
    for n in [x for x in sys.argv[1:] if "=" not in x]:
        R=json.load(open(f"ev/{n}-rep.json")); y=w=0
        for r in R:
            a=rule(r,**kw)
            if not a: continue
            ok=norm(a[0]) in norm(ref(n,r)).split(); y+=ok; w+=not ok
            if show=="1" or (show=="w" and not ok): print("  right" if ok else "  WRONG",r["heard"],"->",a[0],a[1:],"| second",*r["best"][1:2],"| said:",ref(n,r)[:90])
        print(n,len(R),"nonsense words, changed right",y,"wrong",w)
