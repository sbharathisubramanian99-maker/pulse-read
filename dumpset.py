# Reads ready-made sound files with a finished phone file and keeps its raw output.  dumpset.py <file.onnx> <folder with .f32> <folder for .bin> <part> <parts>
import sys,glob,os; sys.path.insert(0,"."); ck,src_,dst,part,N=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
import numpy as np; src=open("evalm.py").read(); sys.argv=["evalm.py",ck,"1","none"]; exec(src[:src.index("def words(t)")])
os.makedirs(dst,exist_ok=True); F_=sorted(glob.glob(src_+"/*.f32"))
for i,f in enumerate(F_):
    if i%N==part: run([np.fromfile(f,"float32")],[dst+"/"+os.path.basename(f)[:-4]+".bin"])
print("part",part,"done",len(F_))
