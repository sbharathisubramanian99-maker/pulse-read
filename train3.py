import sys,re,json,time,random,math,os,numpy as np,torch,torch.nn.functional as F; sys.path.insert(0,".")
from lasr import Lasr; from data3 import *
torch.set_num_threads(4); torch.manual_seed(4); np.random.seed(4)
name=sys.argv[1]; STEPS=int(sys.argv[2]); LR=float(sys.argv[3]); start=sys.argv[4] if len(sys.argv)>4 else None
R=random.Random(name); E,etr,etu,ete=eka(); C=Set(["cv-1","cv-2"]); Y=Set([f"syn-{k}" for k in range(4)]); Z=Set([f"syn2-{k}" for k in range(5)]+["syn2fix"]); wrong=re.compile("adviz|inciz|raiz|exciz|gastres",re.I); N=Set([f"np-{k}" for k in range(6)]); V=Set([f"syn{s}-{k}" for s in (3,4) for k in range(4)])
A=[(E,r) for r in etr if good(r)]; B=[(C,r) for r in C.R if good(r)]; D=[(Y,r) for r in Y.R if good(r)]; D2=[(Z,r) for r in Z.R if good(r) and not wrong.search(r["text"])]; G=[(N,r) for r in N.R if good(r)]; D3=[(V,r) for r in V.R if good(r)]; h=lambda q:sum(r["n"] for _,r in q)/16000/3600
print("recordings: real medical %d (%.1f h), Indian English %d (%.1f h), practice op notes %d (%.1f h), practice medical terms %d of %d (%.1f h), lectures %d of %d (%.1f h), practice cancer words and dates %d of %d (%.1f h)"%(len(A),h(A),len(B),h(B),len(D),h(D),len(D2),len(Z.R),h(D2),len(G),len(N.R),h(G),len(D3),len(V.R),h(D3)),flush=True)
M=Lasr("../models/medasr-fp32/model.onnx")
if start: M.load_state_dict(torch.load(start))
M.train(); P=list(M.parameters()); avg=[p.detach().clone() for p in P]; O=torch.optim.AdamW([{"params":[p for p in P if p.ndim>1],"weight_decay":.01},{"params":[p for p in P if p.ndim<2],"weight_decay":0.}],lr=LR,betas=(.9,.98),eps=1e-8)
said=[]
def stream():
    while True:
        c=[]
        for q,m in ((B,3),(G,6)):
            bySp={}
            for x in q: bySp.setdefault(x[1]["sp"],[]).append(x)
            c+=[x for v in bySp.values() for x in R.sample(v,min(len(v),m))]
        d=R.sample(D,len(D)*3//10)+R.sample(D2,len(D2)*3//10)+R.sample(D3,len(D3)*8//10); print("one round: real medical %d, practice speech %d, Indian English %d"%(2*len(A),len(d),len(c)),flush=True) if not said else None; said.append(1); yield from batches(R,A+A+d+c,C,100)
S=stream(); T0=time.time(); av=None; warm=100; done=0; bad=0
for step in range(1,STEPS+1):
    x,n,I=next(S); L=Lasr.out_len(n); lr=LR*min(1,step/warm)*(.5*(1+math.cos(math.pi*max(0,step-warm)/(STEPS-warm)))*.95+.05)
    for g in O.param_groups: g["lr"]=lr
    with torch.autocast("cpu",dtype=torch.bfloat16): y=M(x,L,drop=.1)
    tl=torch.tensor([len(i) for i in I]); loss=F.ctc_loss(F.log_softmax(y.float(),-1).transpose(0,1),torch.tensor(sum(I,[])),L,tl,reduction="sum",zero_infinity=True)/tl.sum(); O.zero_grad(set_to_none=True); loss.backward(); gn=float(torch.nn.utils.clip_grad_norm_(P,1.)); done+=float(n.sum())/100; v=float(loss.detach())
    if math.isfinite(gn) and math.isfinite(v): # one faulty calculation must never reach the model
        O.step()
        with torch.no_grad(): torch._foreach_lerp_(avg,[p.detach() for p in P],max(.004,1/(step+1)))
    else:
        O.zero_grad(set_to_none=True); bad+=1; torch.save((step,x,n,I),"badbatch.pt"); print("step %d skipped, faulty calculation, group"%step,tuple(x.shape),"loss",v,"size",gn,flush=True); assert bad<=15 and all(torch.isfinite(p).all() for p in P),"too many faulty steps"
        if step%250 and step!=STEPS: continue
        v=av if av is not None else 0.
    av=v if av is None else av*(1-max(.03,1/step))+max(.03,1/step)*v
    if step%20==0 or step==3: print("step %d of %d  loss %.3f  size %.1f  %.0f s, %.1f h of speech, %.0fx"%(step,STEPS,av,gn,time.time()-T0,done/3600,done/(time.time()-T0)),flush=True)
    if step%250==0 or step==STEPS:
        k=[a for a,_ in M.named_parameters()]; sd=M.state_dict(); sd={**sd,**dict(zip(k,avg))}; torch.save(sd,f"ck/{name}-{step}.tmp"); os.replace(f"ck/{name}-{step}.tmp",f"ck/{name}-{step}.pt")
print("finished",flush=True)
