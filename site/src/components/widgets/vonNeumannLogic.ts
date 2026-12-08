export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Toy source: first bit of each pair is 1 with prob p; the second is the complement of the first with prob c, else a fresh p-biased bit. c = 0 is independent. */
export function genBits(n: number, p: number, c: number, seed: number): number[] {
  const r = rng(seed)
  const bits: number[] = []
  while (bits.length < n) {
    const a = r() < p ? 1 : 0
    const b = r() < c ? 1 - a : r() < p ? 1 : 0
    bits.push(a, b)
  }
  return bits.slice(0, n)
}
export type Pair = { a: number; b: number; out: 0 | 1 | null }
export function vonNeumann(bits: number[]): { pairs: Pair[]; out: number[] } {
  const pairs: Pair[] = []
  for (let i = 0; i + 1 < bits.length; i += 2) {
    const a = bits[i], b = bits[i + 1]
    pairs.push({ a, b, out: a === b ? null : a === 0 ? 0 : 1 })
  }
  return { pairs, out: pairs.flatMap((q) => (q.out === null ? [] : [q.out])) }
}
export const frac1 = (bits: number[]) => (bits.length ? bits.reduce((s, x) => s + x, 0) / bits.length : NaN)
