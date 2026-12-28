import sys,torch; sys.path.insert(0,"."); from export import export
sd=torch.load("ck/b-1500.pt",mmap=True); export(sd,"ck/b.int8.onnx","ck/b.fp32.onnx")
