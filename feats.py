# The same sound features as in the app, for many recordings at once.
import torch,numpy as np,math
def _mel(n=128,lo=125.,hi=7500.,N=512,sr=16000):
    m=lambda f:1127*np.log(1+f/700); a,b=m(lo),m(hi); d=(b-a)/(n+1); W=np.zeros((n,N//2+1),"float32"); f=m(np.arange(N//2)*sr/N)
    for i in range(n):
        l,c,r=a+i*d,a+(i+1)*d,a+(i+2)*d; W[i,:N//2]=np.where((f>l)&(f<r),np.where(f<=c,(f-l)/(c-l),(r-f)/(r-c)),0)
    return torch.tensor(W)
MEL=_mel(); WIN=.5-.5*torch.cos(2*math.pi*torch.arange(400)/399)
def fbank(x):
    fr=x.unfold(-1,400,160)*WIN; p=torch.fft.rfft(fr,512).abs()**2; return torch.log(torch.clamp(p@MEL.T,min=torch.finfo(torch.float32).eps))
if __name__=="__main__":
    src=open("dump.py").read(); a=src.index("def feat"); import kaldi_native_fbank as knf; exec(src[a:src.index("g=np.random")]); x=np.random.default_rng(0).normal(0,.05,48000).astype("float32"); y=feat(x); z=fbank(torch.tensor(x)[None])[0].numpy(); print(y.shape,z.shape,"largest difference",np.abs(y-z).max())
