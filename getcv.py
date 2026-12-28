import sys
from huggingface_hub import hf_hub_download
from concurrent.futures import ThreadPoolExecutor
L=[int(x) for x in sys.argv[1:]]
def g(i): return hf_hub_download("WillHeld/india_accent_cv",f"data/train-{i:05d}-of-00034.parquet",repo_type="dataset",local_dir="../data/cvin")
with ThreadPoolExecutor(4) as p:
    for x in p.map(g,L): print(x)
