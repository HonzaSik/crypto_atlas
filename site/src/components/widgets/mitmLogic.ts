// Toy meet-in-the-middle on double encryption, 8-bit block, 6-bit keys (chapter: cryptanalysis). Pure logic.
export const KEYS = 64
/** Toy invertible cipher, NOT secure. 205 is the inverse of 5 modulo 256. */
const rotl8 = (x: number, r: number) => ((x << r) | (x >>> (8 - r))) & 255
const rotr8 = (x: number, r: number) => rotl8(x, 8 - r)
export const enc = (k: number, x: number) => rotl8(((((x ^ k) * 5) + k) & 255), 3)
export const dec = (k: number, y: number) => ((((rotr8(y, 3) - k) & 255) * 205) & 255) ^ k
export const enc2 = (k1: number, k2: number, p: number) => enc(k2, enc(k1, p))

export function mitm(pairs: [number, number][]) {
  const [p, c] = pairs[0]
  const table = new Map<number, number[]>() // intermediate -> K1 list
  for (let k1 = 0; k1 < KEYS; k1++) {
    const x = enc(k1, p)
    table.set(x, [...(table.get(x) ?? []), k1])
  }
  let cand: [number, number][] = []
  for (let k2 = 0; k2 < KEYS; k2++) for (const k1 of table.get(dec(k2, c)) ?? []) cand.push([k1, k2])
  const afterEach = [cand.length]
  for (const [pp, cc] of pairs.slice(1)) {
    cand = cand.filter(([k1, k2]) => enc2(k1, k2, pp) === cc)
    afterEach.push(cand.length)
  }
  return { candidates: cand, afterEach, work: { mitm: 2 * KEYS, brute: KEYS * KEYS } }
}
