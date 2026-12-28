#!/bin/bash
# After the second training round: test speech for new words, then compare the saved copies on the tuning speakers only.
cd /tmp/claude-0/s/302918052252/scratchpad/work; P="../venv/bin/python -I"
while kill -0 $(cat train.pid) 2>/dev/null; do sleep 5; done
grep -q "^finished" train-c.log || { echo "STOPPED EARLY" > final_c.done; exit 1; }
for k in 0 1 2 3; do $P heldt.py $k > heldt-$k.log 2>&1 & done; wait
: > ev-tune.log; for m in "b-1500 1" "c-3000 1" "c-3000 0.7" "c-2750 1" "c-2500 1" "c-2000 1"; do set -- $m; echo "== $1 share $2" >> ev-tune.log; $P evalm.py ck/$1.pt $2 tu,tucut >> ev-tune.log 2>&1; done
: > ev-held.log; for m in "orig 0" "ck/b-1500.pt 1" "ck/c-3000.pt 1"; do set -- $m; echo "== $1" >> ev-held.log; $P evalm.py $1 $2 held >> ev-held.log 2>&1; done
echo READY > final_c.done
