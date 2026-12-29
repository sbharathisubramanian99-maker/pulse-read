# Sentences of the tuning speakers, cut at their quiet places as if the doctor paused there: every part alone, and the whole joined again, read by the phone's model.
import sys,json,re,numpy as np,torch,torch.nn.functional as F,onnxruntime as o; sys.path.insert(0,"."); from feats import fbank; from data import eka,cuts
part,N=int(sys.argv[1]),int(sys.argv[2]); so=o.SessionOptions(); so.intra_op_num_threads=1; S=o.InferenceSession("ck/c.int8.onnx",so)
def run(w,f): x=fbank(torch.from_numpy(np.pad(w,(0,max(0,4000-len(w)))).astype("float32")[None])).numpy(); y=S.run(None,{"x":x,"mask":np.ones(x.shape[:2],"int64")})[0][0]; F.log_softmax(torch.from_numpy(y),-1).numpy().astype("float32").tofile(f)
E,tr,tu,te=eka(); q=[r for r in tu if r["err"][0]<=max(3,.8*r["err"][1]) and "on" in r]; J=[]
for i,r in enumerate(q):
    if i%N!=part: continue
    x=E.wav(r); x=x/max(1e-4,np.abs(x).max())*.4; k=[0]
    for _,p in cuts(E,r,x):
        if p-k[-1]>16000*.9 and len(x)-p>16000*.7: k.append(p)
    k.append(len(x))
    if len(k)<3: continue
    k=k[:9]; P=[np.pad(x[a:b],2400) for a,b in zip(k,k[1:])]
    for j,p in enumerate(P): run(p,f"ev/cutp/{i}-{j}.bin")
    run(np.concatenate(P),f"ev/cutp/{i}-w.bin"); J.append(dict(i=i,n=len(P),ref=r["text"],sec=[len(p)/16000 for p in P],all=k[-1]==len(x)))
json.dump(J,open(f"ev/cutp-{part}.json","w")); print(part,len(J),"sentences",sum(j["n"] for j in J),"parts")
