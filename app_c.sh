cd /tmp/claude-0/s/302918052252/scratchpad/work; P="../venv/bin/python -I"; rm -f app_c.done
TH=1 $P dumpreal.py ck/b.int8.onnx realb 0 1 0 6 > dumpb.log 2>&1
for k in 0 1 2 3; do (TH=1 $P dumpreal.py ck/c.int8.onnx realc $k 4 > dumpc-$k.log 2>&1) & done; wait
TH=4 $P evalm.py ck/c.int8.onnx 1 kl,slow,sf,sfh,sfy c8 > ev-l-c8.log 2>&1
echo done > app_c.done
