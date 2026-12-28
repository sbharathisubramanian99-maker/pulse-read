# Builds the language guide: how likely each word piece is after the ones before it (interpolated Kneser-Ney, then thinned out).
import sys,json,re,numpy as np,time,collections; sys.path.insert(0,"."); from tokz import split,rank,tok
N=int(sys.argv[1]); KEEP=int(sys.argv[2]); OUT=sys.argv[3]; SRC=sys.argv[4] if len(sys.argv)>4 else "lm/text.txt"; T0=time.time(); B=9
low={t:i for i,t in enumerate(tok)}; canon=np.arange(512)
for i,t in enumerate(tok):
    if i<4: continue
    canon[i]=low.get(t.lower(),i)
    if re.fullmatch(r"▁?\d+",t): canon[i]=3 if t[0]=="▁" else 2
DIG={2,3}; cache={}
def word(w):
    if w not in cache:
        c="".join(x for x in w if x in rank); s=split("▁"+c,1.3,2,1) if c else None; o=[]
        for x in s or []:
            k=int(canon[rank[x]])
            if k in DIG and o and o[-1] in DIG: continue
            o.append(k)
        cache[w]=o
    return cache[w]
S=[]; 
for l in open(SRC): 
    v=[k for w in l.split() for k in word(w)]
    if v: S.append(1); S.extend(v)
S=np.array(S,"uint64"); L=len(S); start=np.flatnonzero(S==1); pos=np.arange(L)-np.repeat(start,np.diff(np.append(start,L))); print("pieces",L,"%.0f s"%(time.time()-T0),flush=True)
def keys(n):
    k=np.zeros(L-n+1,"uint64")
    for j in range(n): k=(k<<np.uint64(B))|S[j:L-n+1+j]
    return k[pos[n-1:]>=n-1]
b=np.uint64(B)
raw=[None]+[np.unique(keys(n),return_counts=True) for n in range(1,N+1)]; print("different sequences",[len(r[0]) for r in raw[1:]],"%.0f s"%(time.time()-T0),flush=True)
K=[None]*(N+1); Cn=[None]*(N+1); K[N],Cn[N]=raw[N]; mask=lambda n:np.uint64((1<<(B*n))-1); first=lambda k,n:k>>np.uint64(B*(n-1))
for n in range(N-1,0,-1): # lower orders: in how many different places was it seen
    k,c=raw[n]; h=raw[n+1][0]&mask(n); u,d=np.unique(h,return_counts=True); q=np.zeros(len(k),"int64"); q[np.searchsorted(k,u)]=d; bos=first(k,n)==1; q[bos]=c[bos]; ok=q>0; K[n],Cn[n]=k[ok],q[ok]
P=[None]*(N+1); G=[None]*(N+1); H=[None]*(N+1) # p, share left for shorter memory, contexts
k,c=K[1],Cn[1].astype(float); c=np.where(k==1,0,c); V=len(k)-1; D=.5; tot=c.sum(); P[1]=np.maximum(c-D,0)/tot+D*(c>0).sum()/tot/V; P[1][k==1]=1e-6
for n in range(2,N+1):
    k,c=K[n],Cn[n].astype(float); n1,n2,n3,n4=[(Cn[n]==i).sum() for i in(1,2,3,4)]; Y=n1/(n1+2*n2); d=np.array([0,1-2*Y*n2/n1,2-3*Y*n3/n2,3-4*Y*n4/n3]); dc=d[np.minimum(Cn[n],3)]
    ctx=k>>b; u,i=np.unique(ctx,return_inverse=True); tot=np.bincount(i,c); g=np.bincount(i,dc)/tot; lo=P[n-1][np.searchsorted(K[n-1],k&mask(n-1))]; P[n]=(c-dc)/tot[i]+g[i]*lo; H[n]=(u,tot)
print("probabilities ready %.0f s"%(time.time()-T0),flush=True)
# thin out: drop what a shorter memory predicts almost as well
keep=[None]*(N+1); need=None; gain=[None]*(N+1); rawc=lambda n,k:raw[n][1][np.searchsorted(raw[n][0],k)]
for n in range(N,1,-1):
    k=K[n]; c=rawc(n,k).astype(float); lo=P[n-1][np.searchsorted(K[n-1],k&mask(n-1))]; u,tot=H[n]; i=np.searchsorted(u,k>>b); g=np.bincount(i,P[n]) # crude share
    gain[n]=c*np.abs(np.log(P[n]/lo)); gain[n][(c<2)&(n>2)]*=.25
CI=[None]*(N+1); SI=[None]*(N+1)
for n in range(2,N+1): CI[n]=np.searchsorted(K[n-1],K[n]>>b); SI[n]=np.searchsorted(K[n-1],K[n]&mask(n-1))
def pick(th):
    o=[None]*(N+1); tot=0; must=None
    for n in range(N,1,-1):
        m=gain[n]>=th*(1 if n>2 else .5)
        if must is not None: m|=must
        o[n]=m; tot+=m.sum(); must=np.zeros(len(K[n-1]),bool); must[CI[n][m]]=True; must[SI[n][m]]=True
    o[1]=np.ones(len(K[1]),bool); return o,tot+len(K[1])
a,z=0.,400.
for _ in range(18):
    t=(a+z)/2; o,s=pick(t); a,z=(t,z) if s>KEEP else (a,t)
keep,s=pick(z); print("kept",s,[int(x.sum()) for x in keep[1:]],"limit %.2f"%z,"%.0f s"%(time.time()-T0),flush=True)
# share left for shorter memory, exact for what was kept
bow=[None]*(N+1); KK=[None]+[K[n][keep[n]] for n in range(1,N+1)]; PP=[None]+[P[n][keep[n]] for n in range(1,N+1)]
low1=PP[1]; 
for n in range(1,N): bow[n]=np.zeros(len(KK[n]))
for n in range(2,N+1): # probability of the shorter memory within the thinned model equals its stored value (all shorter ones are kept)
    k=KK[n]; j=np.searchsorted(KK[n-1],k&mask(n-1)); assert (KK[n-1][j]==(k&mask(n-1))).all(); lo=PP[n-1][j]; c=np.searchsorted(KK[n-1],k>>b); assert (KK[n-1][c]==(k>>b)).all()
    m=len(KK[n-1]); s1=np.bincount(c,PP[n],m); s2=np.bincount(c,lo,m); has=np.bincount(c,minlength=m)>0; bow[n-1]=np.where(has,np.log(np.clip(1-s1,1e-4,1))-np.log(np.clip(1-s2,1e-4,1)),0)
bow[N]=np.zeros(len(KK[N]))
np.savez(f"lm/{OUT}.npz",canon=canon,**{f"k{n}":KK[n] for n in range(1,N+1)},**{f"p{n}":np.log(PP[n]) for n in range(1,N+1)},**{f"b{n}":bow[n] for n in range(1,N+1)})
# file for the app: a hash table, 4 bytes for each sequence (16 bits to recognise it, 8 bits probability, 8 bits share)
M=0xffffffff
def fmix(h): h=h.astype("uint64"); h^=h>>np.uint64(16); h=h*np.uint64(0x85ebca6b)&np.uint64(M); h^=h>>np.uint64(13); h=h*np.uint64(0xc2b2ae35)&np.uint64(M); return h^(h>>np.uint64(16))
A=[];Q=[]
for n in range(1,N+1):
    h=np.full(len(KK[n]),0x811c9dc5,"uint64")
    for j in range(n): h=((h^((KK[n]>>np.uint64(B*j))&np.uint64(511)))*np.uint64(0x01000193))&np.uint64(M)
    A.append(h); q=np.clip(np.round(-np.log(PP[n])*16),0,254).astype("uint64"); w=np.clip(np.round(bow[n]*24)+160,0,255).astype("uint64"); Q.append((q+np.uint64(1))<<np.uint64(8)|w)
A=np.concatenate(A);Q=np.concatenate(Q); size=int(len(A)/.8)|1; T=np.zeros(size,"uint32"); idx=(fmix(A)*np.uint64(size)>>np.uint64(32)).astype("int64"); fp=(fmix(A^np.uint64(0x9e3779b9))>>np.uint64(16)); val=(fp<<np.uint64(16)|Q).astype("uint32"); left=np.arange(len(A))
while len(left): # place all, those that meet a taken place move on by one
    i=idx[left]; free=T[i]==0; f=left[free]; i=i[free]; u,j=np.unique(i,return_index=True); T[u]=val[f[j]]; done=np.zeros(len(A),bool); done[f[j]]=True; left=left[~done[left]]; idx[left]=(idx[left]+1)%size
head=np.array([0x314d4c50,N,size,len(A)],"uint32"); open(f"lm/{OUT}.bin","wb").write(head.tobytes()+canon.astype("uint16").tobytes()+T.tobytes()); print("file %.1f MB"%((16+1024+4*size)/1e6),"%.0f s"%(time.time()-T0))
