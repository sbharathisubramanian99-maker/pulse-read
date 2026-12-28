cd /tmp/claude-0/s/302918052252/scratchpad/work; P="../venv/bin/python -I"; rm -f exam_c.done
(TH=2 $P evalm.py ck/b-1500.pt 1 te,tecut,tenoise,cv,quiet > ev-exam-b.log 2>&1) &
(TH=2 $P evalm.py ck/c-3000.pt 1 te,tecut,tenoise,cv,quiet > ev-exam-c.log 2>&1) &
wait; echo done > exam_c.done
