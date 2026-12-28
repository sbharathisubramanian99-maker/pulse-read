# Open-access surgical case reports (CC BY and CC0 only) from Europe PMC: only the text about the case is kept, to count which words follow each other.
import urllib.request,urllib.parse,json,re,time,os,sys,threading
from concurrent.futures import ThreadPoolExecutor
os.makedirs("txt/pmc",exist_ok=True); T0=time.time(); LIM=float(sys.argv[2]); N=int(sys.argv[1])
def get(u):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"generic-client"}),timeout=25).read().decode("utf8","replace")
        except Exception as e: err=e; time.sleep(1.5*(i+1))
    return ""
J='(JOURNAL:"Cureus" OR JOURNAL:"Surgical Case Reports" OR JOURNAL:"World J Surg Oncol" OR JOURNAL:"J Med Case Rep" OR JOURNAL:"BMC Surg" OR JOURNAL:"Case Rep Surg")'
OP='("under general anesthesia" OR "under general anaesthesia" OR laparotomy OR laparoscopic OR "was excised" OR "spinal anesthesia" OR intraoperative)'
Q=[(f'{J} AND {OP} AND AFF:"India" AND (LICENSE:"cc by" OR LICENSE:"cc0") AND IN_EPMC:Y AND OPEN_ACCESS:Y',N*6//10),(f'{J} AND {OP} AND PUB_TYPE:"case-report" AND NOT AFF:"India" AND (LICENSE:"cc by" OR LICENSE:"cc0") AND IN_EPMC:Y AND OPEN_ACCESS:Y',N*4//10)]
ids=[]
for q,n in Q:
    c="*"; got=0
    while got<n:
        r=json.loads(get("https://www.ebi.ac.uk/europepmc/webservices/rest/search?"+urllib.parse.urlencode(dict(query=q,format="json",pageSize=1000,cursorMark=c,resultType="lite"))) or "{}")
        L=[x["pmcid"] for x in r.get("resultList",{}).get("result",[]) if x.get("pmcid")]; 
        if not got: print("hits",r.get("hitCount"),flush=True)
        ids+=L[:n-got]; got+=len(L); c=r.get("nextCursorMark"); 
        if not L or not c: break
print(len(ids),"articles chosen",flush=True); ok=0; words=0; lock=threading.Lock()
def one(p):
    global ok,words
    f=f"txt/pmc/{p}.txt"
    if os.path.exists(f) or time.time()-T0>LIM: return
    x=get(f"https://pmc-oa-opendata.s3.amazonaws.com/{p}.1/{p}.1.xml"); 
    if not x: return
    lic=re.search(r"creativecommons\.org/(licenses/by/|publicdomain/zero)",x)
    if not lic: return
    a=x.find("<body"); b=x.find("</body>"); y=x[a:b]; y=re.sub(r"<(table-wrap|fig|xref|disp-formula|inline-formula|table)\b.*?</\1>"," ",y,flags=re.S); P=re.findall(r"<(?:p|title)\b[^>]*>(.*?)</(?:p|title)>",y,flags=re.S)
    import html; t="\n".join(re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>","",q))) for q in P); t=re.sub(r"\s*\[[\d,\s–-]*\]","",t); open(f,"w").write(t)
    with lock: ok+=1; words+=len(t.split())
with ThreadPoolExecutor(12) as ex: list(ex.map(one,ids))
print("fetched",ok,"articles",words,"words %.0f s"%(time.time()-T0),"| all on disk",len(os.listdir("txt/pmc")))
