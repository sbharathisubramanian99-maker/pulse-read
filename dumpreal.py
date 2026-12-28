# Reads the held-out recordings with a finished phone file and keeps its raw output for the app test.  dumpreal.py <file.onnx> <folder in ev/> <part> <parts> [first] [last]
import sys,json,os; sys.path.insert(0,"."); ck,name,part,N=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); a=int(sys.argv[5]) if len(sys.argv)>5 else 0; z=int(sys.argv[6]) if len(sys.argv)>6 else 10**9
import numpy as np; src=open("evalm.py").read(); sys.argv=["evalm.py",ck,"1","none"]; exec(src[:src.index("def words(t)")])
E,tr,tu,te=eka(); Q=[r for r in te if r["err"][0]<=max(3,.8*r["err"][1])]+[r for r in tu if r["err"][0]<=max(3,.8*r["err"][1])]; ref=json.load(open("ev/real.json")); assert ref==[r["text"] for r in Q],"order"
os.makedirs("ev/"+name,exist_ok=True)
for i,r in enumerate(Q):
    if i%N!=part or i<a or i>=z: continue
    x=E.wav(r); run([np.pad(x/max(1e-4,np.abs(x).max())*.4,2400)],[f"ev/{name}/{i}.bin"])
print("part",part,"done")
