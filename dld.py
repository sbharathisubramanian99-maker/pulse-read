from huggingface_hub import snapshot_download
snapshot_download("ekacare/eka-medical-asr-evaluation-dataset",repo_type="dataset",local_dir="../data/eka",allow_patterns=["en/*","README.md","dataset_info.json"])
