// Needham-Schroeder public-key protocol, Lowe's attack and fix (chapter: protocols). Pure logic.
export type Party = 'A' | 'M' | 'B'
export type Step = {
  from: Party
  to: Party
  label: string
  note: string
  /** secrets Mallory knows after this step */
  mallory: string[]
  /** true if the run stops here */
  abort?: boolean
}

export function loweRun(fix: boolean): { steps: Step[]; mallorySecrets: string[]; bobFooled: boolean } {
  const msg2 = fix ? 'P_A(K_A, K_B, B)' : 'P_A(K_A, K_B)'
  const steps: Step[] = [
    { from: 'A', to: 'M', label: 'P_M(K_A, A)', note: 'Alice voluntarily starts a run with Mallory. Mallory decrypts it and learns K_A.', mallory: ['K_A'] },
    { from: 'M', to: 'B', label: 'P_B(K_A, A)', note: 'Mallory re-encrypts the same content under Bob\'s key and claims to be Alice.', mallory: ['K_A'] },
    { from: 'B', to: 'A', label: msg2, note: fix
      ? 'Bob answers "Alice" and now names himself inside the message. Mallory cannot read it and relays it to Alice.'
      : 'Bob answers "Alice". Mallory cannot read it and relays it unchanged to Alice.', mallory: ['K_A'] },
  ]
  if (fix) {
    steps.push({ from: 'A', to: 'A', label: 'expected M, found B', note: 'Alice decrypts, sees identity B while her partner is M, and aborts. Mallory never receives P_M(K_B).', mallory: ['K_A'], abort: true })
    return { steps, mallorySecrets: ['K_A'], bobFooled: false }
  }
  steps.push(
    { from: 'A', to: 'M', label: 'P_M(K_B)', note: 'Alice treats message (2) as Mallory\'s reply and returns K_B encrypted for Mallory. She acts as a decryption oracle, because (2) does not say who sent it.', mallory: ['K_A', 'K_B'] },
    { from: 'M', to: 'B', label: 'P_B(K_B)', note: 'Mallory re-encrypts K_B for Bob. Bob believes he talks to Alice, Mallory knows K_A and K_B.', mallory: ['K_A', 'K_B'] },
  )
  return { steps, mallorySecrets: ['K_A', 'K_B'], bobFooled: true }
}
