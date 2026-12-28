# Medical words that occur in the texts but are still unknown to the app, with the number of different texts they occur in.
import re,collections,json,glob,os
L=[l.split() for l in open("/home/user/pulse-read/model/words.txt").read().split("\n")]; known={w.lower() for l in L for w in l}
def lines(p):
    with open(p,encoding="utf8",errors="ignore") as f: yield from f
C=collections.Counter(); D=collections.defaultdict(set)
for i,l in enumerate(lines("lm/text.txt")):
    for w in set(re.findall(r"(?<![A-Za-z])[a-z]{5,}(?![A-Za-z])",l)):
        if w not in known: C[w]+=1
print(len(C),"unknown words;",sum(c>=3 for c in C.values()),"three times or more;",sum(c==2 for c in C.values()),"twice")
for lo,hi in ((8,10**6),(5,7),(4,4),(3,3),(2,2)):
    x=[w for w,c in C.items() if lo<=c<=hi]; print(lo,len(x)," ".join(sorted(x)[:: max(1,len(x)//60)]))
json.dump(C,open("more/rare.json","w"))
