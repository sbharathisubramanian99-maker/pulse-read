# Packs a trained model into the app's download parts.  pack.py <model.int8.onnx> <target folder> <name before the parts>
import onnx,hashlib,json,os,sys,numpy as np,onnxruntime as o
src,dst,pre=sys.argv[1:4]; tmp="ck/ext-"+pre; os.makedirs(tmp,exist_ok=True)
for q in os.listdir(tmp): os.remove(tmp+"/"+q)
m=onnx.load(src); onnx.save_model(m,tmp+"/graph.onnx",save_as_external_data=True,all_tensors_to_one_file=True,location="weights.bin",size_threshold=1024,convert_attribute=False)
a=o.InferenceSession(src); b=o.InferenceSession(tmp+"/graph.onnx"); x=np.random.default_rng(1).normal(-8,3,(1,400,128)).astype("float32"); f={"x":x,"mask":np.ones((1,400),"int64")}; assert np.array_equal(a.run(None,f)[0],b.run(None,f)[0])
d=open(tmp+"/weights.bin","rb").read(); g=open(tmp+"/graph.onnx","rb").read(); P=20*1024*1024; parts=[]
def put(n,b): open(dst+"/"+n,"wb").write(b); return dict(name=n,size=len(b),sha256=hashlib.sha256(b).hexdigest())
graph=put(f"{pre}.graph.onnx",g)
for i in range(0,len(d),P): parts.append(put(f"{pre}.weights.{i//P:02d}.bin",d[i:i+P]))
old=json.load(open("/home/user/pulse-read/model/model.json")); json.dump(dict(name=old["name"],id=pre,graph=graph,size=len(d),parts=parts,tokens=old["tokens"]),open(dst+"/model.json","w"),ensure_ascii=False); print(graph["size"],len(d),[p["name"] for p in parts])
