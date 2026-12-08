// Toy Hellman table over an 8-bit key space (chapter: cryptanalysis). Pure logic.
export function rng(seed: number) {
  let s = (seed >>> 0) || 1
  return () => {
    s ^= s << 13; s >>>= 0
    s ^= s >>> 17
    s ^= s << 5; s >>>= 0
    return s
  }
}
export const N = 256
/** Random function f: key -> "ciphertext" (stands in for f(k)=E_k(P0)). */
export function makeF(seed: number): number[] {
  const r = rng(seed * 7919 + 13)
  return Array.from({ length: N }, () => r() % N)
}
export type Chain = { path: number[]; sp: number; ep: number }
export function buildTable(f: number[], m: number, t: number, seed: number): Chain[] {
  const r = rng(seed * 104729 + 7)
  const chains: Chain[] = []
  for (let i = 0; i < m; i++) {
    const sp = r() % N
    const path = [sp]
    for (let j = 0; j < t; j++) path.push(f[path[j]])
    chains.push({ path, sp, ep: path[t] })
  }
  return chains
}
/** Keys x_0..x_{t-1} are covered: f(x_j)=x_{j+1}. */
export function covered(chains: Chain[]): Set<number> {
  const s = new Set<number>()
  for (const c of chains) for (let j = 0; j < c.path.length - 1; j++) s.add(c.path[j])
  return s
}
/** Chains whose end-point already occurred as end-point of an earlier chain (merged). */
export const mergedCount = (chains: Chain[]) => chains.length - new Set(chains.map((c) => c.ep)).size

export type Lookup = { found: boolean; key?: number; steps: number[]; falseAlarms: number; rebuilds: number[] }
export function lookup(f: number[], chains: Chain[], t: number, key: number): Lookup {
  const C = f[key]
  const steps: number[] = []
  let falseAlarms = 0
  const rebuilds: number[] = []
  let y = C
  for (let s = 0; s < t; s++) {
    steps.push(y)
    for (let ci = 0; ci < chains.length; ci++) {
      const c = chains[ci]
      if (c.ep !== y) continue
      rebuilds.push(ci)
      const j = c.path.slice(0, t).findIndex((x) => f[x] === C)
      if (j >= 0) return { found: true, key: c.path[j], steps, falseAlarms, rebuilds }
      falseAlarms++
    }
    y = f[y]
  }
  return { found: false, steps, falseAlarms, rebuilds }
}
