# Saves the model's raw letter scores for each recording, so that decoding methods can be compared quickly.
import sys; part=int(sys.argv[1]); sys.argv[1]="none"
src=open("trim.py").read(); exec(src[src.index("exec("):src.index("r=med()")])
import onnxruntime as o,kaldi_native_fbank as knf,os
os.makedirs("lg",exist_ok=True); so=o.SessionOptions(); so.intra_op_num_threads=1; ss=o.InferenceSession("ext/graph.onnx",so,providers=["CPUExecutionProvider"])
def feat(x):
    p=knf.FbankOptions(); p.frame_opts.dither=0; p.frame_opts.snip_edges=True; p.frame_opts.window_type="hanning"; p.frame_opts.samp_freq=16000; p.frame_opts.preemph_coeff=0; p.frame_opts.remove_dc_offset=False; p.mel_opts.num_bins=128; p.mel_opts.low_freq=125; p.mel_opts.high_freq=7500
    b=knf.OnlineFbank(p); b.accept_waveform(16000,x.tolist()); b.input_finished(); return np.stack([b.get_frame(i) for i in range(b.num_frames_ready)])
g=np.random.default_rng(3)
for c in json.load(open("set.json"))[part::4]:
    x=rd(c); y=segs(x,.15,1)
    for tag,z in (("t",y),("n",segs(x+g.normal(size=len(x)).astype("float32")*np.sqrt((x**2).mean())*10**(-12/20),.15,1))):
        F=feat(z.astype("float32"))[None]; q=ss.run(None,{"x":F,"mask":np.ones(F.shape[:2],"int64")})[0][0]; q=q-np.log(np.exp(q-q.max(1,keepdims=True)).sum(1,keepdims=True))-q.max(1,keepdims=True)
        q.astype("float32").tofile(f"lg/{tag}{c['k']}.bin")
