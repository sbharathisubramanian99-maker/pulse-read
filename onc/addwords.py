import re,json,subprocess
P="/home/user/pulse-read/model/words.txt"; L=[l.split() for l in open(P).read().rstrip("\n").split("\n")]; known={w.lower() for l in L for w in l}
bad=set("schirrhous whartin nullizygous hemicricoidectomy epitheliotropic li ney luc goldie barcelona milan alexis fibrillar gardner clark lockwood wallace bernard brooke ferguson thompson montgomery conley abbe kerr enneking peripancreatico celiacomesenteric sigmoidorectal hyperfixation intratumour cisplatinum oxaliplatinum hybrid".split())|{"geffy","cyphos","oxiplat","pemecad","glioz","leucorin"}
w=lambda f:[x.lower() for x in dict.fromkeys(open(f).read().split())]
one=lambda x:(len(x)>5 and x.endswith("s") and x[:-1] in known) or (x.endswith("ies") and x[:-3]+"y" in known)
new=[x for f in("onc/more.txt","onc/more2.txt") for x in w(f) if re.fullmatch("[a-z]+",x) and x not in known and x not in bad and not one(x)]; new=list(dict.fromkeys(new))
common="klatskin krukenberg kaposi wilms ivor lewis mckeown hurthle postcricoid extralevator wertheim urethrostomy hickman napsin metronomic pringle pancreatosplenectomy burkitt oligodendroglioma bisegmentectomy glissonectomy laryngopharyngectomy trisectionectomy osteoradionecrosis neu chemoport".split()
names="sugarbaker karnofsky siewert couinaud breslow billroth pancoast bricker studer hautmann witzel stamm janeway limberg karapandzic estlander bakamjian schobinger macfee groshong broviac portacath masaoka fuhrman".split()
A=[x for x in dict.fromkeys(common+names+"downstaged restaged reirradiation urostomy isosulfan hypometabolic coloanal lymphovenous fiducial tomotherapy micrometastasis micrometastases multifocality multicentricity postmastectomy cytoreduced immunostain sacrectomy submandibulectomy mandibulotomy parametrectomy peribiliary".split()) if x not in known]
B=[x for x in new if x not in A]; D=[x for x in "deruxtecan emtansine nedaplatin nimotuzumab".split() if x not in known]; E=[x for x in w("onc/brands.txt") if x not in known and x not in bad]
for i,X in ((0,A),(2,B),(4,D),(5,E)): L[i]+=X
open(P,"w").write("\n".join(" ".join(l) for l in L)+"\n"); json.dump(dict(common=A,rest=B,drugs=D,brands=E),open("onc/added.json","w")); print(len(A),"common,",len(B),"other,",len(D)+len(E),"drugs"); print(" ".join(B)); print(" ".join(E)); print([len(l) for l in L])
