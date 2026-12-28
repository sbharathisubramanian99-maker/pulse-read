# Lets Indian-language voices read English the way many Indian speakers do: hard t and d, one sound for v and w, every r spoken.
import re,random
TD=re.compile(r"tʃ|dʒ|[tdɾ]")
def unflap(us,gb): # American English softens many t and d sounds; the British reading shows which one it was
    a=us.split(" "); b=gb.split(" "); o=[]
    for i,w in enumerate(a):
        g=[m[0] for m in TD.finditer(b[i])] if len(a)==len(b) else []; u=[m[0] for m in TD.finditer(w)]; k=-1
        def f(m):
            nonlocal k; k+=1; return m[0] if m[0]!="ɾ" else (g[k] if len(g)==len(u) and g[k] in "td" else "t")
        w=TD.sub(f,w)
        if len(a)==len(b) and "ɒ" in b[i] and "ɑːɹ" not in w: w=w.replace("ɑː","ɒ")
        o.append(w)
    return " ".join(o)
def speak(p,lang,R): # p: American reading without softened sounds
    c=lambda *x:R.choice(x); te=lang=="te"
    for a,b in (("tʃ","C"),("dʒ","J"),("ɔːɹ","oːR"),("ɑːɹ","aːR"),("ɜːɹ","aR"),("ɜː",c("aR","eR","aR")),("ɚ",c("aR","aR","eR")),("ɪɹ",c("ijaR","iːR")),("ɛɹ","eːR"),("ʊɹ","uːR"),("oʊ","oː"),("əʊ","oː"),("eɪ","eː"),("aɪ","aɪ"),("aʊ","aʊ"),("ɔɪ","oɪ"),
        ("ɒ",c("o","aː","o") if te else c("ɔ","o","aː")),("ɔː",c("aː","oː")),("ɔ","o"),("ɑː",c("aː","o")),("ʌ","a" if te else "ə"),("ɐ","a" if te else "ə"),("ə",c("a","a","e") if te else "ə"),("æ",c("a","a","æ") if not te else c("a","a","e")),("ɛ","e"),("ʊ","u") if te else ("ʊ","ʊ"),
        ("t","ʈ"),("d","ɖ"),("θ","t"),("ð","d"),("ɹ","R"),("w","ʋ"),("v","ʋ")): p=p.replace(a,b)
    p=re.sub("ŋ(?![kɡ])","nɡ",p); p=p.replace("ŋ","n") if te else p
    if te: p=re.sub("(?<![a])ɪ","i",p); z=c("ɟ","s","ɟ"); m=dict(C="c",J="ɟ",R="r",ʃ=c("ʂ","ɕ"),ʒ="ɟ",z=z,f="pʰ")
    elif lang=="ne": m=dict(C="c",J="ɟ",R="ɾ",ʃ="ʃ",ʒ="ɟ",z=c("ɟ","s"),f="pʰ",ʋ="w")
    else: m=dict(C="c",J="ɟ",R="r",ʃ="ʃ",ʒ=c("ʒ","ɟ"),z="z",f="f")
    return "".join(m.get(ch,ch) for ch in p)
