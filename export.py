# Puts trained weights back into the app's compact speech model. Same graph, same way of rounding as the original file.
import sys,onnx,numpy as np,torch; from onnx import numpy_helper as nh; sys.path.insert(0,".")
FP="../models/medasr-fp32/model.onnx"; Q8="../models/sherpa-onnx-medasr-ctc-en-int8-2025-12-25/model.int8.onnx"
def names(): # parameter key -> name inside the file
    g=onnx.load(FP).graph; init={i.name:i for i in g.initializer}; N={}
    for n in g.node:
        for i in n.input:
            if i in init and len(init[i].dims) and np.prod(init[i].dims)>=256:
                k=n.name.replace("/m/","").replace("encoder/","").replace("/MatMul","").replace("/Conv","").replace("/Add","").replace("/Mul",""); N[k+(".bias" if len(init[i].dims)==1 and "norm" not in k else ".weight")]=(i,tuple(init[i].dims))
    return N
def pairs(sd): # trained parameters -> {file name: values in the file's own shape}
    N=names(); O={}
    def put(k,v): 
        n,d=N[k]; v=v.float().numpy(); 
        if v.shape!=d: v=v.T if v.T.shape==d else v.reshape(d)
        O[n]=v.copy()
    Tsq={"self_attn_q_proj","self_attn_k_proj","self_attn_v_proj","self_attn_o_proj"} # square: must be turned explicitly
    for i in range(17):
        for k,v in sd.items():
            p=f"layers.{i}.p."
            if not k.startswith(p): continue
            q=k[len(p):]
            if q=="dw_bias": put(f"layers.{i}/conv/depthwise_conv.bias",v); continue
            f=q.replace("feed_forward1_linear","feed_forward1/linear").replace("feed_forward2_linear","feed_forward2/linear").replace("self_attn_","self_attn/").replace("conv_pointwise","conv/pointwise").replace("conv_depthwise","conv/depthwise"); put(f"layers.{i}/{f}.weight",v.t() if v.ndim==2 else v)
    for a,b,t in (("d0","subsampler/dense_0.weight",1),("d0b","subsampler/dense_0.bias",0),("c0","subsampler/conv_0.weight",0),("c0b","subsampler/conv_0.bias",0),("c1","subsampler/conv_1.weight",0),("c1b","subsampler/conv_1.bias",0),("d1","subsampler/dense_1.weight",1),("d1b","subsampler/dense_1.bias",0),("out","out_norm.weight",0),("headb","ctc_head.bias",0)): put(b,sd[a].t() if t else sd[a])
    put("ctc_head.weight",sd["head"][:,:,None]); return O
def quant(v):
    lo,hi=min(float(v.min()),0.),max(float(v.max()),0.); s=np.float32(np.float64(np.float32(hi)-np.float32(lo))/255); z=int(round(-lo/float(s))); return np.clip(np.rint(v/s)+z,0,255).astype("uint8"),s,z
def export(sd,out8,outf=None):
    O=pairs(sd); m=onnx.load(Q8); I={i.name:i for i in m.graph.initializer}; nq=nf=0; left=set(O)
    for n,v in O.items():
        if n+"_quantized" in I:
            q,s,z=quant(v); I[n+"_quantized"].CopyFrom(nh.from_array(q,n+"_quantized")); a=I[n+"_scale"]; a.CopyFrom(nh.from_array(np.array(s,"float32").reshape(tuple(a.dims)),n+"_scale")); b=I[n+"_zero_point"]; b.CopyFrom(nh.from_array(np.array(z,"uint8").reshape(tuple(b.dims)),n+"_zero_point")); nq+=1; left.discard(n)
        elif n in I: assert tuple(I[n].dims)==v.shape,(n,v.shape,tuple(I[n].dims)); I[n].CopyFrom(nh.from_array(v.astype("float32"),n)); nf+=1; left.discard(n)
    assert not left,sorted(left)[:5]; onnx.save(m,out8); print("rounded",nq,"other",nf,"->",out8)
    if outf:
        m=onnx.load(FP); I={i.name:i for i in m.graph.initializer}
        for n,v in O.items(): I[n].CopyFrom(nh.from_array(v.astype("float32"),n))
        onnx.save(m,outf)
if __name__=="__main__":
    from lasr import Lasr
    M=Lasr(FP); export(M.state_dict(),"ck/check.onnx"); a={i.name:nh.to_array(i) for i in onnx.load(Q8).graph.initializer}; b={i.name:nh.to_array(i) for i in onnx.load("ck/check.onnx").graph.initializer}
    d=[(k,a[k].shape,float(np.abs(a[k].astype("float64")-b[k].astype("float64")).max())) for k in a if not np.array_equal(a[k],b[k])]; print("parts that differ from the original file:",len(d),"of",len(a),d[:6])
