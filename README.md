# Pulse Read

Voice to text op notes that run on the phone, for Android (Chrome) and iPhone (Safari). This is still a test
version: it has not been checked on enough phones to be used for patient records.

- Speech is turned into text in the browser. The page is set to block connections to any other website.
- Notes are saved only in the browser on the phone. They are not encrypted and not backed up.
- The speech model (154 MB) downloads once and is then kept on the phone.
- No build step. Serve this folder over HTTPS, for example with GitHub Pages (branch `main`, folder `/`).
- After changing any file listed in `sw.js`, raise `VERSION` there so that phones pick up the change.

| File | Purpose |
|---|---|
| `index.html`, `js/app.js` | The screen: note, saved notes, word fixes, phone check |
| `js/note.js`, `js/notes.js` | Op note headings and moving between them; saving on the phone |
| `js/commands.js` | Spoken punctuation, layout and voice commands |
| `js/check.js`, `model/words.txt` | Points out doubtful words and every drug name |
| `js/capture.js`, `js/mic.js` | Microphone |
| `js/engine.js`, `js/audio.js` | Runs the speech model in a worker; pause detection and sound features |
| `js/terms.js` | Finds op note terms and short forms such as PET CT or D lap by their sound and the words around them. Holds no drug names on purpose |
| `sw.js` | Offline use and updates |

Tests: `node test/commands.test.mjs`, `node test/note.test.mjs` and `node test/terms.test.mjs`.

The speech model is Google's MedASR and has its own terms and use restrictions: see `NOTICE` and `licences/`.
