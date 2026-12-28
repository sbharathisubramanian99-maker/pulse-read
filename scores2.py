# raw scores of the EARLIER model for recordings of the training speakers that name a drug: a tuning set for the drug name rule
import sys,os,json,re,random,numpy as np,torch,torch.nn.functional as F; sys.path.insert(0,"."); torch.set_num_threads(int(os.environ.get("TH","4")))
from lasr import Lasr; from feats import fbank; from data import eka
L=[l.split() for l in open("/home/user/pulse-read/model/words.txt").read().strip().split("\n")]; D={w.lower() for w in L[4]+L[5]}
E,tr,tu,te=eka(); q=[r for r in tr if r["err"][0]<=max(3,.8*r["err"][1]) and any(w in D for w in re.findall(r"[a-z]{4,}",r["text"].lower()))]; random.Random(5).shuffle(q); seen={}; Q=[]
for r in q:
    k=re.sub(r"[^a-z]","",r["text"].lower()); seen[k]=seen.get(k,0)+1
    if seen[k]<=2: Q.append(r)
q=Q[:int(sys.argv[1])]; out="drug"; os.makedirs("ev/"+out,exist_ok=True); print(len(Q),"recordings name a drug, using",len(q),"seconds",sum(r["n"] for r in q)//16000,flush=True)
if len(sys.argv)>2: raise SystemExit
M=Lasr("../models/medasr-fp32/model.onnx").eval(); W=[]
for r in q: x=E.wav(r); W.append(np.pad(x/max(1e-4,np.abs(x).max())*.4,2400))
order=sorted(range(len(W)),key=lambda i:len(W[i])); B=[];cur=[]
for i in order:
    if cur and len(W[i])*(len(cur)+1)>16000*200: B.append(cur);cur=[]
    cur.append(i)
B.append(cur)
for b in B:
    n=max(max(len(W[i]) for i in b),4000); x=np.zeros((len(b),n),"float32")
    for k,i in enumerate(b): x[k,:len(W[i])]=W[i]
    LL=torch.tensor([Lasr.out_len(1+(max(len(W[i]),4000)-400)//160) for i in b])
    with torch.no_grad(),torch.autocast("cpu",dtype=torch.bfloat16): y=M(fbank(torch.from_numpy(x)),LL).float()
    for k,i in enumerate(b): F.log_softmax(y[k,:LL[k]],-1).numpy().astype("float32").tofile(f"ev/{out}/{i}.bin")
json.dump([r["text"] for r in q],open(f"ev/{out}.json","w")); print("done")
