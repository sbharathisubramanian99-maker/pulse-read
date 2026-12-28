from huggingface_hub import snapshot_download
from concurrent.futures import ThreadPoolExecutor
L=["vits-piper-en_US-arctic-medium","vits-piper-en_GB-vctk-medium","vits-piper-en_US-libritts_r-medium"]
with ThreadPoolExecutor(3) as p: list(p.map(lambda r:snapshot_download("csukuangfj/"+r,local_dir="../models/"+r),L))
import json
for r in L:
    import glob
    j=json.load(open(glob.glob(f"../models/{r}/*.onnx.json")[0])); m=j.get("speaker_id_map",{}); print(r,"speakers",j["num_speakers"],"rate",j["audio"]["sample_rate"],{k:v for k,v in m.items() if len(m)<20 or k in("p248","p251","p376")}); print("   ",open(f"../models/{r}/MODEL_CARD").read().replace("\n"," | ")[:420])
