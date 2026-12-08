// TOY 32-bit block cipher (4-round Feistel, 16-bit halves). Illustration only, not secure.
export const ROUNDS = 4
export const roundKey = (key: number, i: number) => (Math.imul(key >>> 0, 2 * i + 1) + 0x1234 * i + (key >>> 16)) & 0xffff
export const F = (r: number, k: number) => {
  const x = Math.imul((r ^ k) & 0xffff, 0x9e37) >>> 0
  return ((x >>> 5) ^ (x << 3) ^ r) & 0xffff
}

export type FeistelStep = { round: number; k: number; f: number; L: number; R: number }

/** Runs the rounds with the given round keys; returns the trace (index 0 = input) and the output block (halves swapped after the last round). */
export function feistelTrace(block: number, keys: number[]) {
  let L = (block >>> 16) & 0xffff
  let R = block & 0xffff
  const steps: FeistelStep[] = [{ round: 0, k: 0, f: 0, L, R }]
  keys.forEach((k, i) => {
    const f = F(R, k)
    ;[L, R] = [R, L ^ f]
    steps.push({ round: i + 1, k, f, L, R })
  })
  return { steps, out: ((R << 16) | L) >>> 0 }
}
export const keysOf = (key: number) => Array.from({ length: ROUNDS }, (_, i) => roundKey(key, i + 1))
export const encBlock = (b: number, key: number) => feistelTrace(b, keysOf(key)).out
export const decBlock = (b: number, key: number) => feistelTrace(b, keysOf(key).reverse()).out

export type Mode = 'ECB' | 'CBC' | 'CTR'
const u = (x: number) => x >>> 0
export const ctrBlock = (nonce: number, i: number) => u(((nonce & 0xffff) << 16) | (i & 0xffff))

export function encryptBlocks(mode: Mode, P: number[], key: number, iv: number): number[] {
  const C: number[] = []
  P.forEach((p, i) => {
    if (mode === 'ECB') C.push(encBlock(p, key))
    else if (mode === 'CBC') C.push(encBlock(u(p ^ (i ? C[i - 1] : iv)), key))
    else C.push(u(p ^ encBlock(ctrBlock(iv, i + 1), key)))
  })
  return C
}
export function decryptBlocks(mode: Mode, C: number[], key: number, iv: number): number[] {
  return C.map((c, i) => {
    if (mode === 'ECB') return decBlock(c, key)
    if (mode === 'CBC') return u(decBlock(c, key) ^ (i ? C[i - 1] : iv))
    return u(c ^ encBlock(ctrBlock(iv, i + 1), key))
  })
}

export const strToBlocks = (s: string) => {
  const out: number[] = []
  for (let i = 0; i < s.length; i += 4) {
    let v = 0
    for (let j = 0; j < 4; j++) v = (v << 8) | ((s.charCodeAt(i + j) || 32) & 0xff)
    out.push(u(v))
  }
  return out
}
export const blockToStr = (b: number) => [24, 16, 8, 0].map((s) => String.fromCharCode((b >>> s) & 0xff)).join('')
export const hex = (b: number, w = 8) => u(b).toString(16).padStart(w, '0')
