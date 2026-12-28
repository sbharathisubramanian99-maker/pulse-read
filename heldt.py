# Medical words read by test voices that were never used in training: words kept out of the practice, and words that were practised.
import json,re,random,collections,os,sys,glob,subprocess,time,numpy as np,soundfile as sf,sherpa_onnx as s
sys.path.insert(0,"."); T0=time.time(); R=random.Random(77); held=json.load(open("tr/held.json")); W=lambda t:re.findall(r"[a-z]+",t.lower())
txt=lambda f:[r[1] if isinstance(r,list) else r["text"] for r in json.load(open(f))]
from data import eka; E,tr,tu,te=eka(); real=collections.Counter(w for r in tr for w in W(r["text"])); first=collections.Counter(w for t in txt("tr/syn.json") for w in W(t)); second=collections.Counter(w for t in txt("tr/syn2.json") for w in W(t)); lect=collections.Counter(w for k in range(6) for r in json.load(open(f"tr/np-{k}.t.json")) for w in W(r["text"])); cv=collections.Counter(w for k in (1,2) for r in json.load(open(f"tr/cv-{k}.t.json")) for w in W(r["text"]))
from gen2us import us
seen=lambda w:max(c[w]+c[us(w)] for c in (real,first,second,lect,cv))
never=[w for w in held if seen(w)==0]; print("kept out",len(held),"never in any training text",len(never),"| in some text:",[w for w in held if seen(w)])
new=sorted({w for f in glob.glob("more/*.txt") if "words" not in f for w in W(open(f).read()) if len(w)>5}); prac=[w for w in new if second[w]+second[us(w)]>0 and real[w]+real[us(w)]+first[w]+first[us(w)]==0 and w not in held]; R.shuffle(prac); prac=prac[:len(never)]; print("practised in the second round only",len(prac),prac[:12])
J=[]
for g,L in (("never",never),("practised",prac)):
    for i,w in enumerate(L):
        for v in (31,32): J.append(dict(g=g,w=w,v=v,say=w,text=w))
        for v in (33,34): J.append(dict(g=g,w=w,v=v,say=f"The next word is {w}, full stop",text=f"The next word is {w} {{full stop}}"))
json.dump(J,open("held-list.json","w")); print(len(J),"clips")
D="../models/kokoro-int8-multi-lang-v1_0/"; from phonemizer.backend import EspeakBackend; import espeakng_loader; from phonemizer.backend.espeak.wrapper import EspeakWrapper; EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
B=EspeakBackend("en-gb",with_stress=True,language_switch="remove-flags"); tk={l.rsplit(" ",1)[0] for l in open(D+"tokens.txt",encoding="utf8").read().split("\n") if l}; lex=open("lex3.txt",encoding="utf8").read(); have={l.split(" ",1)[0] for l in lex.split("\n")}; miss=[w for w in never+prac if w not in have]; p=B.phonemize(miss,strip=True) if miss else []; p=[{"choledochal":"kˌəʊlɪdˈɒkəl"}.get(w,q) for w,q in zip(miss,p)]
open("lex4.txt","w",encoding="utf8").write(lex.rstrip("\n")+"\n"+"".join(f"{w} {' '.join(c for c in q if c in tk)}\n" for w,q in zip(miss,p))); print("taught the voices",len(miss),"words",list(zip(miss,p))[:4],flush=True)
if sys.argv[1:]==['look']: raise SystemExit
PART=int(sys.argv[1]) if len(sys.argv)>1 else 0; N=4 if len(sys.argv)>1 else 1
tt=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=D+"model.int8.onnx",voices=D+"voices.bin",tokens=D+"tokens.txt",data_dir=D+"espeak-ng-data",lexicon="lex4.txt"),num_threads=1))); os.makedirs("held",exist_ok=True)
import soxr
for i,j in list(enumerate(J))[PART::N]:
    f=f"held/{i}.f32"
    if os.path.exists(f): continue
    a=tt.generate(j["say"],sid=j["v"],speed=1.0+.1*(i%3)); x=soxr.resample(np.array(a.samples,"float32"),a.sample_rate,16000); x=x/max(1e-4,np.abs(x).max())*.4+np.random.default_rng(i).normal(0,.004*(i%3),len(x)); np.pad(x,2400).astype("float32").tofile(f)
print("made",len(J),"in %.0f s"%(time.time()-T0))
