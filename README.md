# ShalyaVaani

Voice to text op notes that run on the phone. This is the phone test version: it checks the microphone,
speed and accuracy on real iPhones and Android phones. It is not for patient records.

- Speech is turned into text in the browser. The page is set to block connections to any other website.
- The speech model (154 MB) downloads once and is then kept on the phone.
- No build step. Serve this folder over HTTPS, for example with GitHub Pages (branch `main`, folder `/`).
- After changing any file listed in `sw.js`, raise `VERSION` there so that phones pick up the change.

| File | Purpose |
|---|---|
| `js/engine.js` | Downloads, checks and runs the speech model in a worker |
| `js/audio.js` | Pause detection, resampling and sound features |
| `js/commands.js` | Spoken punctuation, layout and voice commands |
| `js/app.js`, `index.html` | The test page |
| `sw.js` | Offline use |

The speech model is Google's MedASR and has its own terms and use restrictions: see `NOTICE` and `licences/`.
