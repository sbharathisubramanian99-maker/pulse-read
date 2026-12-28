// Passes microphone sound on in blocks of about 0.1 seconds.
registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(4096); this.n = 0; }
  process([input]) {
    const x = input[0]; if (!x) return true;
    for (let i = 0; i < x.length; i++) { this.b[this.n++] = x[i]; if (this.n === this.b.length) { this.port.postMessage(this.b.slice()); this.n = 0; } }
    return true;
  }
});
