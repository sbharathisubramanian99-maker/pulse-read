# saves the new model's raw scores for real recordings, to test the app's corrections on them:  scores.py <checkpoint> <folder> <sets>
import sys,os,json,numpy as np,torch,torch.nn.functional as F; sys.path.insert(0,"."); torch.set_num_threads(4)
from lasr import Lasr; from feats import fbank; from data import eka
ck,out,sets=sys.argv[1:4]; M=Lasr("../models/medasr-fp32/model.onnx").eval()
if ck!="orig": M.load_state_dict(torch.load(ck,mmap=True))
E,tr,tu,te=eka(); q=[r for s in sets.split(",") for r in {"te":te,"tu":tu}[s] if r["err"][0]<=max(3,.8*r["err"][1])]; os.makedirs("ev/"+out,exist_ok=True); W=[]
for r in q: x=E.wav(r); W.append(np.pad(x/max(1e-4,np.abs(x).max())*.4,2400))
order=sorted(range(len(W)),key=lambda i:len(W[i])); B=[];cur=[]
for i in order:
    if cur and len(W[i])*(len(cur)+1)>16000*240: B.append(cur);cur=[]
    cur.append(i)
B.append(cur)
for b in B:
    n=max(max(len(W[i]) for i in b),4000); x=np.zeros((len(b),n),"float32")
    for k,i in enumerate(b): x[k,:len(W[i])]=W[i]
    L=torch.tensor([Lasr.out_len(1+(max(len(W[i]),4000)-400)//160) for i in b])
    with torch.no_grad(),torch.autocast("cpu",dtype=torch.bfloat16): y=M(fbank(torch.from_numpy(x)),L).float()
    for k,i in enumerate(b): F.log_softmax(y[k,:L[k]],-1).numpy().astype("float32").tofile(f"ev/{out}/{i}.bin")
json.dump([r["text"] for r in q],open(f"ev/{out}.json","w")); print(len(q),"recordings")
