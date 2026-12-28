# Runs the Piper voices directly. espeak-ng turns text into sounds, so any drug or medical word can be spoken.
import json,glob,re,time,unicodedata,numpy as np,onnxruntime as o,espeakng_loader,soxr,soundfile as sf
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend
B={l:EspeakBackend(l,preserve_punctuation=True,with_stress=True,language_switch="remove-flags") for l in ("en-us","en-gb")}
class Voice:
    def __init__(s,r,threads=1):
        f=glob.glob(f"../models/{r}/*.onnx")[0]; s.c=json.load(open(f+".json")); so=o.SessionOptions(); so.intra_op_num_threads=threads; s.m=o.InferenceSession(f,so); s.map=s.c["phoneme_id_map"]; s.rate=s.c["audio"]["sample_rate"]
    def say(s,ipa,sid,speed=1.,noise=.667,w=.8):
        ids=[1,0]
        for ch in unicodedata.normalize("NFD",ipa):
            for i in s.map.get(ch,[]): ids+=[i,0]
        ids.append(2); a=s.m.run(None,{"input":np.array([ids],"int64"),"input_lengths":np.array([len(ids)],"int64"),"scales":np.array([noise,1/speed,w],"float32"),"sid":np.array([sid],"int64")})[0].reshape(-1); return a
def ipa(texts,lang="en-gb"): return B[lang].phonemize(texts,strip=True)
if __name__=="__main__":
    v=Voice("vits-piper-en_US-arctic-medium"); T="Presented with L, U, T, S, comma, D lap done, comma, planned for C, R, S and high peck, full stop. Injection ceftriaxone one gram I, V twice daily in December twenty twenty six."
    p=ipa([T])[0]; print(p); a=time.time(); n=0
    for sid in range(18): x=v.say(p,sid); n+=len(x)/v.rate; sf.write(f"tr/v{sid}.wav",x,v.rate)
    print("speech %.0f s made in %.1f s on one core"%(n,time.time()-a))
