# Training tools of Pulse Read

These scripts were used to train the speech model further and to build the language guide. The app does not need them. They are
kept here so that the work can be continued on another computer. They hold no recordings, notes or personal data.

## Layout

The app is expected in `/home/user/pulse-read`. Put this folder anywhere and create next to it `models/`, `data/` and `venv/`; inside
it the scripts create `tr/` (practice speech), `txt/` (texts), `ev/` (saved scores), `lm/` (guide) and `ck/` (saved models).

    python3 -m venv ../venv
    ../venv/bin/pip install torch --index-url https://download.pytorch.org/whl/cpu
    ../venv/bin/pip install numpy soundfile soxr pyarrow jiwer onnx onnxruntime sherpa-onnx huggingface_hub phonemizer-fork espeakng-loader

| Needed in `models/` | From Hugging Face |
|---|---|
| `medasr-fp32/model.onnx` | the full-size ONNX file of `google/medasr` as converted by the sherpa-onnx project |
| `sherpa-onnx-medasr-ctc-en-int8-2025-12-25`, `kokoro-int8-multi-lang-v1_0`, `vits-piper-en_US-arctic-medium`, `vits-piper-en_GB-vctk-medium`, `vits-piper-en_US-libritts_r-medium` | `csukuangfj/...` |
| `dl-te_IN-venkatesh-medium`, `dl-te_IN-padmavathi-medium`, `dl-ne_NP-chitwan-medium`, `dl-ur_PK-fasih-medium` | `rhasspy/piper-voices` |

## Steps

1. Real speech: `dld.py`, `prep_eka.py` (medical, 0 to 3), `getcv.py`, `prep_cv.py` (Indian English), `prep_np.py` (lectures).
   Speakers for tuning and for the exam are fixed in `data.py`. They must never be used for training.
2. Practice sentences: `gen.py` (first set) and `gen2.py` (operative terms, brand names, exam text; needs `eka_txt.py` first).
   `synth.py`, `synth2.py`, `synth2b.py` read them aloud with the computer voices.
3. `targets.py`, then `targets2.py <sets>`: match words and sound, keep the way the model writes. `CK=<model>` uses a trained model for it.
4. `train.py a 750 ...`, `train.py b 1500 8e-5 ck/a-250.pt` (published as `p2`), then `train2.py c 3000 8e-5 ck/b-1500.pt`
   (published as `p3`). The full-size weights are not kept here; the published 8-bit file scores the same.
   Third round: `gen3.py`, `gen4.py` (cancer words, stages, dates), `synth3.py`, `synth4.py`, `fix2.py` (corrects misspelled lines of the
   second set), targets with `CK=ck/c-3000.pt`, then `train3.py d 3000 8e-5 ck/c-3000.pt`. It uses `data3.py`, which adds other people
   talking far from the phone.
5. `evalm.py <model> <share of the new weights> tu,tucut` compares models on the tuning speakers. Look at the exam speakers
   (`te`, `tecut`, `tenoise`, `cv`) only once, for the chosen model. `heldt.py` makes a test of words that were never practised.
6. `export.py` and `mk8.py` write the 8-bit model, `pack.py <file> <folder> <prefix>` cuts it into parts and writes `model.json`.
7. Language guide: `pmc.py` (case reports), `lmtext.py`, `lmtpl.py`, `lmbuild.py 6 900000 <name> lm/text2.txt`. Compare with
   `scores.py`, `lmev.mjs`, `lmscore.py`, `newdrug.mjs`, `wrongdrug.mjs`.
8. The complete app on saved recordings: `dumpreal.py <file.onnx> <folder> <part> <parts>` keeps the model's raw output,
   `fullreal.mjs` runs every step of the app on it (`app.mjs`), `cmpset.mjs <a> <b> <parts>` and `cmp.mjs` compare two runs,
   `appscore2.mjs <a> <b>` scores short forms, dates and slow speech. `final_c.sh`, `exam_c.sh` and `app_c.sh` show the order used
   for the second round. `polall.mjs` lists every spelling change made in large texts.
9. App tests in a browser (Playwright): `ui.js`, `tpl.js`, `pin.js`, `slowui.js`, `upd.js`, `upg2.js`, `heardui.js`, `oldtest.js`.

`more/` holds the hand-made lists of operative terms and drug names, `lines/` the test sentences and the added pronunciations.

The sources and licences are in `NOTICE` on the `main` branch. The speech model is under the Health AI Developer Foundations terms.

## Newer tests

| Script | What it answers |
|---|---|
| `gate.mjs` | Does the app leave out other voices without losing the doctor's words? |
| `cut2.py`, `cutpol.mjs`, `cutconf.mjs` | When is a second reading of a sentence worth the wait? |
| `oncscore.mjs`, `dayflag.mjs` with `onc/` | Cancer lines, stages and dates |
| `mixfar.py`, `asideui.js`, `upd13.js` | Browser tests: another person in the room, quiet voices, update without a new model |
| `dumpset.py <file.onnx> <folder> <target> <part> <parts>` | Raw output of a model for ready-made sound files (cancer lines, port sizes) |
| `portgen.py`, `portscore.mjs`, `ports.json` | Port sizes, doses and volumes, in quiet and with another person talking |

`evalm.py` has the sets `tutalk10`, `tetalk10` and `tetalk5`: one or two other people talking in the same room, 10 or 5 dB lower than the doctor.
Third round on unseen speakers, wrong words before and after: quiet 9.0 and 8.8%, pauses 16.8 and 15.7%, noise 12.6 and 12.0%, others talking
13.3 and 11.6%, others talking loudly 23.6 and 20.0%, everyday English 32.5 and 33.4%. The lines in `onc/` were partly practised in this round.
