import sys,torch; sys.path.insert(0,"."); torch.set_num_threads(1); from export import export
sd=torch.load("ck/d-3000.pt",mmap=True); print(len(sd),"weights, any broken:",any(not torch.isfinite(v).all() for v in sd.values() if v.is_floating_point())); export(sd,"ck/d.int8.onnx","ck/d.fp32.onnx"); print("exported")
