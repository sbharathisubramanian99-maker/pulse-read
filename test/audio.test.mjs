// Pauses, the noise message and quiet voices of other people. Run: node test/audio.test.mjs
import assert from 'node:assert/strict';
import { Splitter, RATE } from '../js/audio.js';
let seed = 5; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Something like speech: syllables of 0.2 s with short dips between them. db: how much quieter than a voice near the phone.
const voice = (secs, db = 0) => Float32Array.from({ length: secs * RATE }, (_, i) => 0.2 * 10 ** (-db / 20) * (0.02 + Math.abs(Math.sin((Math.PI * i) / RATE / 0.2)) ** 1.5) * Math.sin(i * 0.12) * (0.7 + 0.3 * rnd()));
const quiet = secs => new Float32Array(secs * RATE), room = (x, db) => x.map(v => v + (rnd() - 0.5) * 2 * 0.2 * 10 ** (-db / 20)), join = (...L) => { const o = new Float32Array(L.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of L) { o.set(x, p); p += x.length; } return o; };
function run(x) { const s = new Splitter(RATE), out = []; let noisy = 0; for (let i = 0; i < x.length; i += 1600) { out.push(...s.push(x.slice(i, i + 1600))); noisy += s.noisy; } const e = s.end(); if (e) out.push(e); return { out, noisy, near: out.filter(p => !p.far), far: out.filter(p => p.far) }; }
const secs = p => p.reduce((n, x) => n + x.length, 0) / RATE, doctor = (gap = 1.5) => [voice(3), quiet(gap), voice(2.5), quiet(gap), voice(3), quiet(gap)];

let r = run(room(join(...doctor(), ...doctor()), 50)); assert.equal(r.near.length, 6); assert.equal(r.far.length, 0); assert.equal(r.noisy, 0); assert.ok(secs(r.near) > 17);
// another person, 22 dB quieter, speaks in the pauses
r = run(room(join(...doctor(), voice(3, 22), quiet(1.5), voice(3), quiet(1.5), voice(2, 24), quiet(1.5)), 55)); assert.equal(r.near.length, 4); assert.equal(r.far.length, 2); assert.ok(secs(r.near) > 11.5);
// the first words are never left out, however quiet they are
r = run(room(join(quiet(0.5), voice(3, 24), quiet(1.5)), 60)); assert.equal(r.near.length, 1); assert.equal(r.far.length, 0);
// the doctor speaks 10 dB softer than before: still typed
r = run(room(join(...doctor(), voice(3, 10), quiet(1.5), voice(1, 12), quiet(1.5)), 55)); assert.equal(r.far.length, 0); assert.equal(r.near.length, 5);
// one loud bang does not turn the doctor into a quiet voice
r = run(room(join(...doctor(), voice(0.4, -13), quiet(1.5), ...doctor()), 55)); assert.equal(r.far.length, 0);
// somebody goes on talking while the doctor pauses: the piece still ends, and the quiet voice is cut off
const other = voice(30, 22), mine = join(...doctor(2.5), ...doctor(2.5)); r = run(mine.map((v, i) => v + other[i % other.length])); assert.ok(r.near.length >= 5, `${r.near.length} pieces`); assert.ok(secs(r.near) < 26, `${secs(r.near)} s`);
// the noise message: not for long speech without pauses in a quiet room, but for real noise
assert.equal(run(room(voice(25), 40)).noisy, 0); assert.equal(run(room(join(voice(12), quiet(1), voice(12)), 25)).noisy, 0); assert.ok(run(room(join(voice(12), quiet(1), voice(12)), 9)).noisy > 24);
console.log('all sound tests pass');
