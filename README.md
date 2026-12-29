# Pulse Read

Voice to text op notes that run on the phone, for Android (Chrome) and iPhone (Safari). This is still a test
version: it has not been checked on enough phones to be used for patient records.

- Speech is turned into text in the browser. The page is set to block connections to any other website.
- Notes are saved only in the browser on the phone and are not backed up. With the optional PIN they are encrypted;
  a forgotten PIN cannot be recovered. A short PIN keeps other people out, but not an expert who has the phone.
- The speech model (154 MB) downloads once and is then kept on the phone.
- No build step. Serve this folder over HTTPS, for example with GitHub Pages (branch `main`, folder `/`).
- After changing any file listed in `sw.js`, raise `VERSION` there so that phones pick up the change.

| File | Purpose |
|---|---|
| `index.html`, `js/app.js` | The screen: note, saved notes, word fixes, templates, the doctor's own words, phone check |
| `js/old.js` | Tells people with an old browser what to update |
| `js/note.js`, `js/notes.js`, `js/lock.js` | Templates, their headings and moving between them; saving on the phone; the PIN lock |
| `js/commands.js` | Spoken punctuation, layout and voice commands; stages and TNM (T3N1M0, stage IIB) |
| `js/check.js`, `model/words.txt` | Points out doubtful words and every drug name |
| `js/guide.js`, `model/guide-1.bin` | The language guide: weighs the sounds with what is usually written in medical notes. It never changes a number, a unit, left or right, no or not, or a drug name that was heard. Where it adds one of these for unclear sounds, the place is shown under Check |
| `js/suggest.js` | Suggests words that sound like a doubtful one. The doctor chooses. An unclear drug name is written only when no other drug name sounds as close, and is always shown under Check |
| `js/repair.js` | Writes the real word where the model wrote something that is no word ("traculated"), when one medical word is clearly the closest by letters and by sound. Each one is shown under Check with what was heard |
| `js/british.js` | British spelling: haemorrhage, oesophagus. Only when that form is a known word, and never for a drug name |
| `js/capture.js`, `js/mic.js` | Microphone |
| `js/engine.js`, `js/audio.js` | Runs the speech model in a worker; pause detection and sound features. Reads a finished sentence once more as a whole when a piece of it was unclear. Learns how loud the doctor is: a voice that is far quieter is not typed, and can be added with one tap after Stop |
| `js/terms.js` | Finds op note and cancer terms, short forms such as PET CT or D lap, and dates, by their sound and the words around them. Holds no drug names on purpose |
| `sw.js` | Offline use and updates |

Tests: run each file in `test/` with `node`.

The speech model is a changed version of Google's MedASR, trained further on Indian speech and practice op notes. It has its own terms and use restrictions: see `NOTICE` and `licences/`.
