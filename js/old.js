// Runs before the app. An old browser cannot read the app's code at all, so say what to do instead of showing nothing.
(function () {
  var ok = 'noModule' in document.createElement('script') && 'showModal' in document.createElement('dialog') && !!window.AudioWorkletNode && !!window.WebAssembly;
  try { new RegExp('(?<=a)b'); } catch (e) { ok = false; }
  // The speech engine needs fast processor instructions (SIMD). This is the smallest program that uses them.
  if (ok) ok = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
  if (ok) return; window.tooOld = true;
  document.getElementById('status').textContent = 'This phone’s browser is too old for Pulse Read.';
  var tip = document.getElementById('tip'); tip.hidden = false; tip.textContent = 'iPhone: update to iOS 16.4 or newer (Settings, General, Software Update). Android: update Chrome in the Play Store.';
  document.getElementById('mic').hidden = true;
})();
