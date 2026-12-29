# Reads lines with the unused Kokoro voices and keeps the raw output of the phone model.  px.py <list.json> <folder> <part> <parts> <onnx> [voices]
import sys,json,os,re,numpy as np; sys.path.insert(0,"."); src,out,PART,N,onnx=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; V=[int(v) for v in (sys.argv[6] if len(sys.argv)>6 else "31,32,33,34").split(",")]
import torch,sherpa_onnx as s,soxr,torch.nn.functional as F,onnxruntime as o; from feats import fbank; L=json.load(open(src)); os.makedirs("ev/"+out,exist_ok=True); D="../models/kokoro-int8-multi-lang-v1_0/"; torch.set_num_threads(1)
from phonemizer.backend import EspeakBackend; import espeakng_loader; from phonemizer.backend.espeak.wrapper import EspeakWrapper; EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
lex=f"lex-{out.replace('/','-')}.txt"
if PART==0 or not os.path.exists(lex):
    B=EspeakBackend("en-gb",with_stress=True,language_switch="remove-flags"); tk={l.rsplit(" ",1)[0] for l in open(D+"tokens.txt",encoding="utf8").read().split("\n") if l}; old=open("lex4.txt",encoding="utf8").read(); have={l.split(" ",1)[0] for l in old.split("\n")}; miss=sorted({w for x in L for w in re.findall(r"[a-z]+",x[1].lower()) if w not in have and len(w)>1}); p=B.phonemize(miss,strip=True) if miss else []
    t=old.rstrip("\n")+"\n"+"".join(f"{w} {' '.join(c for c in q if c in tk)}\n" for w,q in zip(miss,p)); open(f"{lex}.{PART}","w",encoding="utf8").write(t); os.replace(f"{lex}.{PART}",lex); print("taught",len(miss),miss[:30])
tt=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=D+"model.int8.onnx",voices=D+"voices.bin",tokens=D+"tokens.txt",data_dir=D+"espeak-ng-data",lexicon=lex),num_threads=1))); so=o.SessionOptions(); so.intra_op_num_threads=1; M=o.InferenceSession(onnx,so)
J=[(i,v) for i in range(len(L)) for v in V]
for n,(i,v) in enumerate(J):
    if n%N!=PART: continue
    f=f"ev/{out}/{i}-{v}"
    if not os.path.exists(f+".f32"):
        a=tt.generate(L[i][1],sid=v,speed=1.0+.08*((i+v)%3)); x=soxr.resample(np.array(a.samples,"float32"),a.sample_rate,16000); x=x/max(1e-4,np.abs(x).max())*.4+np.random.default_rng(n).normal(0,.003*(n%3),len(x)); x=np.pad(x,2400).astype("float32"); x.tofile(f+".f32")
    x=np.fromfile(f+".f32","float32"); y=fbank(torch.from_numpy(x[None])).numpy(); z=M.run(None,{"x":y,"mask":np.ones(y.shape[:2],"int64")})[0][0]; F.log_softmax(torch.from_numpy(z),-1).numpy().astype("float32").tofile(f+".bin")
print("part",PART,"done")
