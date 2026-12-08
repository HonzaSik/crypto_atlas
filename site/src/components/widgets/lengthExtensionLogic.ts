// Toy Merkle-Damgard hash for teaching. NOT secure: 8-byte blocks, 32-bit state, invented mixing function.
export const BLOCK = 8
export const IV = 0x6a09e667 >>> 0

export const toBytes = (s: string): number[] => Array.from(s, (c) => c.charCodeAt(0) & 0xff)

/** MD-strengthening: 0x80, zeros, then 1 byte holding the total message length in bytes (mod 256). */
export function pad(totalLen: number): number[] {
  const out = [0x80]
  while ((totalLen + out.length + 1) % BLOCK !== 0) out.push(0)
  out.push(totalLen & 0xff)
  return out
}

/** Toy compression function F(h, block). */
export function compress(h: number, block: number[]): number {
  let s = h >>> 0
  for (const b of block) {
    s = (Math.imul(s ^ b, 0x01000193) + 0x9e3779b9) >>> 0
    s = (((s << 5) | (s >>> 27)) ^ (s >>> 3)) >>> 0
  }
  return s
}

/** Process data||pad(totalLen) from `state`; data must start on a block boundary. Returns all chaining values after `state`. */
export function run(state: number, data: number[], totalLen: number): number[] {
  const all = [...data, ...pad(totalLen)]
  const states: number[] = []
  let h = state
  for (let i = 0; i < all.length; i += BLOCK) {
    h = compress(h, all.slice(i, i + BLOCK))
    states.push(h)
  }
  return states
}

export const toyHash = (data: number[]): number => run(IV, data, data.length).at(-1)!

/** Secret-prefix MAC H(K || M). */
export const prefixMac = (key: number[], msg: number[]): number => toyHash([...key, ...msg])

/** HMAC with the toy hash: block size b = 8 bytes, key zero-padded (hashed to 4 bytes first if longer than b). */
export function hmac(key: number[], msg: number[]): number {
  let k = key
  if (k.length > BLOCK) k = [0, 0, 0, 0].map((_, i) => (toyHash(key) >>> (24 - 8 * i)) & 0xff)
  const kp = [...k, ...Array(BLOCK - k.length).fill(0)]
  const si = kp.map((x) => x ^ 0x36)
  const so = kp.map((x) => x ^ 0x5c)
  const inner = toyHash([...si, ...msg])
  return toyHash([...so, ...[0, 1, 2, 3].map((i) => (inner >>> (24 - 8 * i)) & 0xff)])
}

/** Attacker knows msg, tag = H(K||msg) and |K| only. Returns forged message and tag. */
export function extend(tag: number, keyLen: number, msg: number[], suffix: number[]) {
  const glue = pad(keyLen + msg.length)
  const forgedMsg = [...msg, ...glue, ...suffix]
  const total = keyLen + forgedMsg.length
  const forgedTag = run(tag, suffix, total).at(-1)!
  return { glue, forgedMsg, forgedTag }
}

export const hex8 = (n: number) => (n >>> 0).toString(16).padStart(8, '0')
