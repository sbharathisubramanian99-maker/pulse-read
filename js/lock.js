// The optional PIN. Notes are locked with a random key, and that key is itself locked with the PIN.
const S = () => crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder(), ROUNDS = 600000; // many rounds make guessing slow
const random = n => crypto.getRandomValues(new Uint8Array(n));
async function fromPin(pin, salt, rounds) {
  const p = await S().importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return S().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, p, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const box = async (key, bytes) => { const iv = random(12); return { iv, data: new Uint8Array(await S().encrypt({ name: 'AES-GCM', iv }, key, bytes)) }; };
const unbox = async (key, b) => new Uint8Array(await S().decrypt({ name: 'AES-GCM', iv: b.iv }, key, b.data));
const load = raw => S().importKey('raw', raw, 'AES-GCM', true, ['encrypt', 'decrypt']);

export const good = pin => /^\d{4,8}$/.test(pin);
export const make = () => load(random(32));
export async function wrap(key, pin) { const salt = random(16); return { salt, rounds: ROUNDS, ...(await box(await fromPin(pin, salt, ROUNDS), new Uint8Array(await S().exportKey('raw', key)))) }; }
// Gives the key, or null when the PIN is wrong.
export async function unwrap(rec, pin) { try { return await load(await unbox(await fromPin(pin, rec.salt, rec.rounds), rec)); } catch { return null; } }
export const seal = async (key, n) => ({ id: n.id, changed: n.changed, box: await box(key, enc.encode(JSON.stringify(n))) });
export const open = async (key, n) => (n.box ? JSON.parse(dec.decode(await unbox(key, n.box))) : n);
