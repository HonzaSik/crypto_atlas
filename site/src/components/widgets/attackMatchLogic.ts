/** Attack classes and the countermeasures the chapter's table lists for each. Pure, no JSX. */
export type AttackClass = { id: string; name: string; examples: string; counters: string[] }

export const ATTACKS: AttackClass[] = [
  { id: 'sca', name: 'Side channel (non-invasive, passive)', examples: 'Timing, simple and differential power analysis (SPA/DPA), EM analysis',
    counters: ['Constant-time code', 'Masking and blinding', 'Random delays and dummy operations', 'Noise generators', 'Hardened coprocessors'] },
  { id: 'fault', name: 'Fault injection (active)', examples: 'Voltage and clock glitches via reader pins, laser and EM pulses',
    counters: ['Voltage, frequency, light and temperature sensors', 'Internal clock', 'Redundant computation and result checks', 'Signature verification after signing'] },
  { id: 'inv', name: 'Invasive', examples: 'Decapsulation, micro-probing of buses, focused-ion-beam circuit edits, layout reverse engineering',
    counters: ['Active shield mesh', 'Bus and memory encryption', 'Scrambled layout', 'Tamper response (erase keys)'] },
  { id: 'logic', name: 'Logical', examples: 'Implementation bugs, API misuse, ill-typed applets, card tearing, protocol flaws',
    counters: ['Code review', 'On-card bytecode verification', 'Controlled loading via GlobalPlatform keys', 'Atomic transactions', 'Protocol analysis'] },
  { id: 'proto', name: 'Protocol and system', examples: 'Cloning of fixed-ID tags, relay attacks on contactless cards, MITM between card and terminal',
    counters: ['Challenge-response with fresh nonces', 'Authenticated results', 'Distance bounding', 'User confirmation on trusted display'] },
]

/** Every countermeasure once, interleaved across classes so the list does not reveal the grouping. */
export const POOL: string[] = (() => {
  const out: string[] = []
  const n = Math.max(...ATTACKS.map((a) => a.counters.length))
  for (let i = 0; i < n; i++) for (const a of ATTACKS) if (a.counters[i]) out.push(a.counters[i])
  return out
})()

export const ownerOf = (counter: string) => ATTACKS.find((a) => a.counters.includes(counter))!

export function judge(attackId: string, chosen: string[]) {
  const a = ATTACKS.find((x) => x.id === attackId)!
  const fit = chosen.filter((c) => a.counters.includes(c))
  const misfit = chosen.filter((c) => !a.counters.includes(c))
  const missing = a.counters.filter((c) => !chosen.includes(c))
  return { fit, misfit, missing, total: a.counters.length }
}
