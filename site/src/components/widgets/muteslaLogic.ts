// Toy uTESLA key chain and receiver (chapter: wsn). Pure logic. F is a toy, not one-way in practice.
export const F = (x: number) => ((((x ^ (x >>> 7)) * 0x9e37) + 0x79b9) >>> 0) & 0xffff
export const toyMac = (key: number, msg: number) => F((key ^ ((msg * 0x1f3) & 0xffff)) & 0xffff)

/** chain[i] = K_i, K_{i-1} = F(K_i), i = 0..n. */
export function makeChain(n: number, seedKey: number): number[] {
  const c = new Array<number>(n + 1)
  c[n] = seedKey & 0xffff
  for (let i = n - 1; i >= 0; i--) c[i] = F(c[i + 1])
  return c
}
export type Disclosure = 'normal' | 'lost' | 'forged'
export type SlotResult = {
  slot: number
  msg: number
  mac: number
  disclosed: number | null
  /** verified: disclosed key passed the F check; verified-late: message verified with K_slot = F^(j-slot)(K_j) from a later authentic K_j */
  status: 'verified' | 'buffered' | 'rejected' | 'verified-late'
  fApplications: number
}
/** Message of slot i (i>=1) is MACed with K_i; K_i is disclosed in slot i+1. Receiver starts with K_0. */
export function simulate(chain: number[], states: Disclosure[]): { slots: SlotResult[]; lastAuth: number } {
  const n = chain.length - 1
  let last = 0
  const slots: SlotResult[] = []
  for (let i = 1; i <= n; i++) {
    const msg = i
    const mac = toyMac(chain[i], msg)
    const st = states[i - 1] ?? 'normal'
    if (st === 'lost') { slots.push({ slot: i, msg, mac, disclosed: null, status: 'buffered', fApplications: 0 }); continue }
    const key = st === 'forged' ? (chain[i] ^ 0x5a5a) & 0xffff : chain[i]
    let x = key
    for (let j = 0; j < i - last; j++) x = F(x)
    if (x === chain[last]) {
      slots.push({ slot: i, msg, mac, disclosed: key, status: 'verified', fApplications: i - last })
      last = i
    } else slots.push({ slot: i, msg, mac, disclosed: key, status: 'rejected', fApplications: i - last })
  }
  // a buffered or rejected slot whose key K_i = F^(j-i)(K_j) follows from a later authentic key K_j has its message verified late
  for (const s of slots) if ((s.status === 'buffered' || s.status === 'rejected') && s.slot < last) { s.status = 'verified-late'; s.fApplications = last - s.slot }
  return { slots, lastAuth: last }
}
