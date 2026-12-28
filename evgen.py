# Saves the sound of the earlier test sentences (Kokoro voices, never used for training), so that a new model can be tested on them.
import sys,time,json,os; part=int(sys.argv[1]); sys.argv[1:]=["none"]; T0=time.time()
src=open("dump.py").read(); head=src[:src.index("g=np.random")].replace('import sys; part=int(sys.argv[1]); sys.argv[1]="none"',''); exec(head)
import subprocess,glob
D="../models/kokoro-int8-multi-lang-v1_0/"; os.makedirs("ev",exist_ok=True)
tt=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=D+"model.int8.onnx",voices=D+"voices.bin",tokens=D+"tokens.txt",data_dir=D+"espeak-ng-data",lexicon="lex3.txt"),num_threads=1)))
def gen(p,sid,speed):
    a=tt.generate(p,sid=sid,speed=speed); f=f"ev/p{part}.wav"; sf.write(f,a.samples,a.sample_rate); subprocess.run(["ffmpeg","-loglevel","error","-y","-i",f,"-ar","16000","-ac","1",f"ev/p{part}k.wav"]); return sf.read(f"ev/p{part}k.wav",dtype="float32")[0]
J=[]
for d,l in (("sf","sfp.json"),("sfh","sfh.json"),("sfy","sfy.json")):
    P=json.load(open(l)); J+=[(d,int(os.path.basename(f).split("-")[0]),int(os.path.basename(f)[:-4].split("-")[1]),P) for f in sorted(glob.glob(d+"/*.bin"))]
KL=json.load(open("klines.json")); J+=[("kl",v,i,[[b,a] for a,b in KL]) for v in (31,32,33,34) for i in range(len(KL))]; SL=json.load(open("slow.json")); J+=[("slow",v,i,SL) for v in (31,33,32,34) for i in range(len(SL)) if os.path.exists(f"slow/{v}-{i}-all.bin")]; n=0
J.sort(key=lambda j:({'kl':0,'slow':1,'sf':2,'sfh':3,'sfy':4}[j[0]],j[2],j[1]))
for d,sid,i,P in J[part::4]:
    if d!="slow":
        out=f"ev/{d}-{sid}-{i}.f32"
        if os.path.exists(out): continue
        x=gen(P[i][1],sid,1.0+.1*(i%3)); x=x+np.random.default_rng(i).normal(0,.004*((i+sid)%3),len(x)); segs(x,.15,1).astype("float32").tofile(out)
    else:
        if os.path.exists(f"ev/slow-{sid}-{i}-all.f32"): continue
        g=np.random.default_rng(sid*100+i); Q=[]
        for t in P[i]: x=gen(t,sid,1.0); w=np.flatnonzero(np.abs(x)>.01); Q.append(x[max(0,w[0]-2400):w[-1]+2400])
        nz=lambda n: g.normal(0,.0015,n)
        for k,x in enumerate(Q): (x+nz(len(x))).astype("float32").tofile(f"ev/slow-{sid}-{i}-p{k}.f32")
        j=np.concatenate([y for x in Q for y in (x,np.zeros(1600))][:-1]); (j+nz(len(j))).astype("float32").tofile(f"ev/slow-{sid}-{i}-all.f32")
    n+=1
print("part",part,n,"of",len(J[part::4]),"%.0f s"%(time.time()-T0),flush=True)
