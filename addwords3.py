# Adds words of surgical case reports, medical exam words and Indian brand names to the app's word list.
import sys,json,re,collections; sys.path.insert(0,".")
import addwords2 as a, rtfix, pyarrow.parquet as pq
P=a.P; L=[l[:] for l in a.L]; low=[{w.lower() for w in l} for l in L]
JUNK=set("""http https didn doesn couldn jamovi openepi editage upto aicular aspaic coical conveed conves impoant inseed moality propey repoing shoest shoness staing teiary veical viually paners pharoah extention impedence intrabdominal laproscopy occuring
pruritis salphingo schwaz novaks emptive crispr goodman harper harrison bailey parikh robbins pearson proffit fernando ganong garg ghai grossman guyton james kanski katzung kharbanda korakhaus nana nance neet nisha paniker paum phillips pqli reddy sabiston shaw soben
sturdevant sympo tripathi udma xiii xray iiia iind yanoff weheim abbf abcde adee aiims alpo anamoly ananthanarayan andrews atleast barre bater bdde bfbb cogdt conc detion dhingra dutta duker elsevier lymphnodes mand ofthe nacl niti wilm christian christmas
davidson clark delhi india indian indrawing href comitans impar leon marshall mcdonald campbell caldwell hawley howe jones kennedy lewis neuro nelson rockwell spee strauss william dunlop gracey bohr isospora? kreb perio nyhan? barr? carey? cohen? congo? wilpar? dgturn? sulfolite? inducer? locator? wellena?""".split()); JUNK={w for w in JUNK if not w.endswith("?")}
PLAIN=set("""abovementioned affordability analytics anonymised anonymized approx attendees barcode collaboratively constitutive contextualize covariates dataset datasets detectability durations endpoint endpoints exclusions flowchart foundational frontline generalisability
generalisable generalizability generalizable impactful integrative interpretability interpretable lockdown mechanistically mentorship misattributed narratively offline outliers overfitting oversizing policymakers proactively quantifiable reclassification recordable reshape
reshaped reshaping roadmap scalability scalable seamlessly standalone sustainability takeaway timeframe timepoint timepoints unaddressed unadjusted unavailability undesired unmet unreported versa wellbeing workspace workups yang onwards underway uploaded misclassification
overestimation underestimation underexplored underpowered underrepresented underserved unquantified fallback curated bolton palmer locator loculi? prussian multilayer confounder confounders centric reviewer socio sociocultural sociodemographic subcategories hydroxy?""".split()); PLAIN={w for w in PLAIN if not w.endswith("?")}
DRUG=set("amoxiclav oteracil gimeracil rapamycin actinomycin metamizole gastrografin isoprenaline cyclosporin cyclosporine acetylsalicylic".split())
NOBRAND=set("mega lacto pari sebo digi zole clav unclog neurone paula populas neuro costus eclat fixderma pancrat querc dermaceutic curcuplex vari orni earwise burnovate? inspan montice".split()); NOBRAND={w for w in NOBRAND if not w.endswith("?")}
words=[w for w in a.rep if w not in JUNK]+[w for w in a.exm if not rtfix.one(w) and w not in JUNK]; words=[w for w in words if not any(w in x for x in low)]
C=collections.Counter()
for r in pq.read_table("txt/indian_drug_mcqa/data/test-00000-of-00001.parquet").to_pylist():
    m=re.match(r"([A-Z][a-z]{3,})",r["medication_name"].strip())
    if m: C[m.group(1).lower()]+=1
brands=[w for w in C if not any(w in x for x in low) and w not in NOBRAND and w not in words]
dr=[w for w in words if w in DRUG]; pl=[w for w in words if w in PLAIN]; med=[w for w in words if w not in DRUG and w not in PLAIN]
json.dump(dict(med=med,plain=pl,drug=dr,brands=brands),open("more/add3.json","w")); print("medical",len(med),"everyday",len(pl),"drugs",len(dr),"brands",len(brands))
