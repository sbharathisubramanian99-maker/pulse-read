from huggingface_hub import HfApi,hf_hub_download
import pyarrow.parquet as pq,json,os
a=HfApi()
for r in ["indian_drug_mcqa","clinical_note_generation_dataset","indian_protocols_based_clinical_QnA","denoising-impact-evaluation-dataset","IndianBrandedDrug-MCQA","medical_records_parsing_validation_set","ekacare_medical_history_summarisation"]:
    i=a.dataset_info("ekacare/"+r,files_metadata=True); f=[(x.rfilename,round((x.size or 0)/1e6,2)) for x in i.siblings if not x.rfilename.startswith(".")]; lic=i.card_data.to_dict().get("license") if i.card_data else None
    print("==",r,"licence",lic,len(f),"files",f[:5])
    if r=="denoising-impact-evaluation-dataset" or sum(s for _,s in f)>200: continue
    for n,_ in f:
        if n.endswith((".parquet",".csv",".json",".jsonl")):
            p=hf_hub_download("ekacare/"+r,n,repo_type="dataset",local_dir="txt/"+r)
            if n.endswith(".parquet"):
                t=pq.read_table(p); print("  ",n,t.num_rows,[c for c in t.column_names]); 
                for row in t.slice(0,2).to_pylist(): print("    ",{k:str(v)[:220] for k,v in row.items()})
            else: print("  ",n,open(p).read(500).replace("\n"," "))
