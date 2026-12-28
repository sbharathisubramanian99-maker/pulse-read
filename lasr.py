# The speech model rebuilt for training. Same calculations as the ONNX file.
import onnx,numpy as np,torch,torch.nn as nn,torch.nn.functional as F
from onnx import numpy_helper as nh
def weights(path):
    m=onnx.load(path); g=m.graph; init={i.name:nh.to_array(i) for i in g.initializer}; W={}; rope=None
    for n in g.node:
        if n.op_type=="Constant" and n.attribute[0].name=="value":
            v=nh.to_array(n.attribute[0].t)
            if v.shape==(1,32,1): rope=v.reshape(-1).copy()
        for i in n.input:
            if i in init and init[i].ndim and init[i].size>=256:
                k=n.name.replace("/m/","").replace("encoder/","").replace("/MatMul","").replace("/Conv","").replace("/Add","").replace("/Mul",""); v=init[i]
                W[k+(".bias" if v.ndim==1 and "norm" not in k else ".weight")]=v.copy()
        for i in n.input:
            if i.endswith("inv_freq") or (i in init and init[i].shape==(1,32,1)): rope=init[i].reshape(-1).copy()
    return W,rope
class Layer(nn.Module):
    N=["norm_feed_forward1","feed_forward1/linear1","feed_forward1/linear2","norm_self_att","self_attn/q_proj","self_attn/k_proj","self_attn/v_proj","self_attn/o_proj","norm_conv","conv/pointwise_conv1","conv/depthwise_conv","conv/pointwise_conv2","norm_feed_forward2","feed_forward2/linear1","feed_forward2/linear2","norm_out"]
    def __init__(s,W,i):
        super().__init__(); s.p=nn.ParameterDict()
        for n in s.N:
            v=torch.tensor(W[f"layers.{i}/{n}.weight"]); s.p[n.replace("/","_")]=nn.Parameter(v.t().contiguous() if v.ndim==2 else v)
        s.p["dw_bias"]=nn.Parameter(torch.tensor(W[f"layers.{i}/conv/depthwise_conv.bias"]))
    def forward(s,x,cos,sin,pad,drop=0.):
        p=s.p; ln=lambda v,w:F.layer_norm(v,(512,),p[w],None,1e-6); D=lambda v:v*((torch.rand(v.shape[0],1,v.shape[2])>=drop).to(v.dtype)/(1-drop)) if drop and s.training else v
        x=1.5*x+.5*D(F.linear(D(F.silu(F.linear(ln(x,"norm_feed_forward1"),p["feed_forward1_linear1"]))),p["feed_forward1_linear2"]))
        h=ln(x,"norm_self_att"); B,T,_=h.shape; q,k,v=[F.linear(h,p[f"self_attn_{c}_proj"]).view(B,T,8,64).transpose(1,2) for c in "qkv"]
        rot=lambda a:a*cos+torch.cat([-a[...,32:],a[...,:32]],-1)*sin
        a=F.scaled_dot_product_attention(rot(q).to(v.dtype),rot(k).to(v.dtype),v,attn_mask=None if pad is None else ~pad[:,None,None,:])
        x=x+D(F.linear(a.transpose(1,2).reshape(B,T,512),p["self_attn_o_proj"]))
        h=F.glu(F.conv1d(ln(x,"norm_conv").transpose(1,2),p["conv_pointwise_conv1"]),1)
        if pad is not None: h=h.masked_fill(pad[:,None,:],0.)
        h=F.silu(F.conv1d(F.pad(h,(15,16)),p["conv_depthwise_conv"],p["dw_bias"],groups=512)); x=2*x+D(F.conv1d(h,p["conv_pointwise_conv2"]).transpose(1,2))
        x=1.5*x+.5*D(F.linear(D(F.silu(F.linear(ln(x,"norm_feed_forward2"),p["feed_forward2_linear1"]))),p["feed_forward2_linear2"]))
        return ln(x,"norm_out")
class Lasr(nn.Module):
    def __init__(s,path):
        super().__init__(); W,rope=weights(path); s.W=W; t=torch.tensor; s.register_buffer("rope",t(rope)); P=nn.Parameter
        s.d0=P(t(W["subsampler/dense_0.weight"]).t().contiguous()); s.d0b=P(t(W["subsampler/dense_0.bias"])); s.c0=P(t(W["subsampler/conv_0.weight"])); s.c0b=P(t(W["subsampler/conv_0.bias"])); s.c1=P(t(W["subsampler/conv_1.weight"])); s.c1b=P(t(W["subsampler/conv_1.bias"])); s.d1=P(t(W["subsampler/dense_1.weight"]).t().contiguous()); s.d1b=P(t(W["subsampler/dense_1.bias"]))
        s.layers=nn.ModuleList(Layer(W,i) for i in range(17)); s.out=P(t(W["out_norm.weight"])); s.head=P(t(W["ctc_head.weight"])[:,:,0]); s.headb=P(t(W["ctc_head.bias"]))
    def front(s,x):
        h=F.relu(F.linear(x,s.d0,s.d0b)).transpose(1,2); h=F.relu(F.conv1d(h,s.c0,s.c0b,stride=2)); h=F.relu(F.conv1d(h,s.c1,s.c1b,stride=2)); return F.linear(h.transpose(1,2),s.d1,s.d1b)
    @staticmethod
    def out_len(n): f=lambda n:(n-5)//2+1; return f(f(n))
    def body(s,h,lens=None,a=0,b=17,drop=0.):
        T=h.shape[1]; t=torch.arange(T,dtype=torch.float32)[:,None]*s.rope[None]; t=torch.cat([t,t],-1); cos,sin=t.cos()[None,None],t.sin()[None,None]
        pad=None if lens is None else torch.arange(T)[None]>=lens[:,None]
        for l in s.layers[a:b]: h=l(h,cos,sin,pad,drop)
        return h
    def top(s,h): return F.linear(F.layer_norm(h,(512,),s.out,None,1e-6),s.head,s.headb)
    def forward(s,x,lens=None,drop=0.): return s.top(s.body(s.front(x),lens,drop=drop))
