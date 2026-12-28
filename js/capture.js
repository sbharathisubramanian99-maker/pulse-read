// Sound from the microphone. Chrome can hand it over directly, which keeps every bit of it even while the phone is
// busy turning speech into text. Other browsers, such as Safari, use an audio worklet (mic.js).
export async function listen(on, way = 'MediaStreamTrackProcessor' in self ? 'direct' : 'worklet') {
  const Ctx = self.AudioContext || self.webkitAudioContext, make = () => new Ctx({ latencyHint: 'playback' });
  let ctx = way === 'worklet' ? make() : null, stream, track, reader, node, block, n = 0, open = true, rate = 0, got = 0, from = 0, till = 0, first;
  ctx?.resume(); // iPhones need this to begin inside the tap
  const heard = new Promise(r => (first = r)), within = ms => Promise.race([heard, new Promise(r => setTimeout(r, ms))]);
  const pass = (x, hz) => {
    if (!open) return; const now = performance.now();
    if (!rate) { rate = hz; from = till = now; block = new Float32Array(Math.round(hz / 10)); on.start(hz); first(true); } else { got += x.length; till = now; }
    for (let i = 0; i < x.length;) {
      const k = Math.min(x.length - i, block.length - n); block.set(x.subarray(i, i + k), n); n += k; i += k;
      if (n === block.length) { const full = block; block = new Float32Array(full.length); n = 0; on.sound(full); }
    }
  };
  const close = () => {
    if (n) on.sound(block.slice(0, n)); n = 0; open = false;
    reader?.cancel().catch(() => {}); node?.disconnect(); stream?.getTracks().forEach(t => t.stop()); ctx?.close().catch(() => {});
  };
  const direct = async () => {
    reader = new MediaStreamTrackProcessor({ track, maxBufferSize: 3000 }).readable.getReader(); // room for 30 seconds
    for (let r; !(r = await reader.read()).done;) { const d = r.value, x = new Float32Array(d.numberOfFrames), hz = d.sampleRate; try { d.copyTo(x, { planeIndex: 0, format: 'f32-planar' }); } finally { d.close(); } pass(x, hz); }
  };
  const worklet = async () => {
    ctx ||= make(); await ctx.audioWorklet.addModule(new URL('./mic.js', import.meta.url)); await ctx.resume();
    node = new AudioWorkletNode(ctx, 'mic', { numberOfOutputs: 1 }); node.port.onmessage = ({ data }) => pass(data, ctx.sampleRate);
    ctx.createMediaStreamSource(stream).connect(node); node.connect(ctx.destination);
  };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    track = stream.getAudioTracks()[0]; track.onended = () => { if (open) on.ended(); };
    track.onmute = () => setTimeout(() => { if (open && rate && track.muted) on.ended(); }, 1500); // a phone call, for example
    if (way === 'direct') { direct().catch(() => {}); if (!(await within(2500))) { await reader?.cancel().catch(() => {}); way = 'worklet'; } }
    if (way === 'worklet') { await worklet(); if (!(await within(5000))) throw Object.assign(new Error('the phone gave no sound'), { name: 'NoSound' }); }
  } catch (e) { close(); throw e; }
  const s = track.getSettings?.() || {};
  return {
    close, way, rate, kind: /bluetooth|airpod|buds|headset|hands-?free/i.test(track.label) ? 'headset' : 'phone',
    filters: ['noiseSuppression', 'autoGainControl', 'echoCancellation'].filter(k => s[k]).join(', ') || 'none',
    share: () => (till - from > 500 ? Math.min(1, (got / rate) * 1000 / (till - from)) : 1), // part of the sound that arrived
  };
}
