import sys,random,json,numpy as np; sys.path.insert(0,"."); from data import eka,noise
E,tr,tu,te=eka(); q=[r for r in tu if r["n"]>16000*7][:80]; J=[]
for i,r in enumerate(q):
    x=E.wav(r); x=x/max(1e-4,np.abs(x).max())*.5; s=np.sqrt((x**2).mean()); R=random.Random(i); amb=np.random.default_rng(i).normal(size=len(x)).astype("float32")*s*10**(-45/20)
    y=noise(R,len(x),E); y=y/(np.sqrt((y**2).mean())+1e-9)*s
    (x+amb).astype("float32").tofile(f"nz/{i}-clean.f32")
    for d in (20,15,10,5): (x+y*10**(-d/20)).astype("float32").tofile(f"nz/{i}-{d}.f32")
    J.append(r["text"])
json.dump(J,open("nz/list.json","w")); print(len(q))
