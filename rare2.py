import sys,json,re,collections; sys.path.insert(0,"."); import rtfix
C=json.load(open("more/rare.json")); L=[l.split() for l in open("/home/user/pulse-read/model/words.txt").read().split("\n")]; known={w.lower() for l in L for w in l}
al="abcdefghijklmnopqrstuvwxyz"
def near(w): # one letter wrong, missing or doubled against a known word: may be a spelling mistake
    s=set()
    for i in range(len(w)+1):
        s.add(w[:i]+w[i+1:]); s|={w[:i]+c+w[i:] for c in al}
        if i<len(w): s|={w[:i]+c+w[i+1:] for c in al}
        if i<len(w)-1: s.add(w[:i]+w[i+1]+w[i]+w[i+2:])
    return sorted((s-{w})&known)
ok,sus=[],[]
for w,c in sorted(C.items()):
    if c<3: continue
    if rtfix.one(w): continue
    n=near(w)
    if n and not (w in (n[0]+"s",) or any(w==x+"s" or w+"s"==x or w==x+"d" or w==x+"n" or w==x+"l" for x in n)): sus.append((w,c,n[0]))
    else: ok.append(w)
print(len(ok),"clean,",len(sus),"close to a known word"); json.dump([ok,sus],open("more/rare2.json","w"))
print(" ".join(ok[:len(ok)//2]))
