/* Symbolic traces of two VSM API attacks from the chapter (no cipher simulated). */
export type Scenario = 'knownKey' | 'twoTime'
export type Msg = { call: string; reply: string; learns?: string; blocked?: string }

export const trace = (s: Scenario): Msg[] => s === 'knownKey' ? [
  { call: 'GenerateKeyPart()', reply: 'E_KM(KMT1)' },
  { call: 'CombineKeyParts(E_KM(KMT1), E_KM(KMT1))', reply: 'E_KM(0)', learns: 'a valid terminal key whose value is 0', blocked: 'rejected: both parts are identical, so the result would be a known value (real dual control needed)' },
  { call: 'export KPD under the terminal key E_KM(0)', reply: 'E_0(KPD)', blocked: 'not reachable: no known terminal key exists' },
  { call: 'decrypt E_0(KPD) offline with the key 0', reply: 'KPD', learns: 'the PIN derivation key; PIN = f(KPD, PAN) for any account' },
] : [
  { call: 'InsertKey(PAN)  (PAN posing as a clear comm. key KC)', reply: 'E_KMC(PAN)' },
  { call: 'ReEncrypt(E_KMC(PAN), E_KM(KPD))  (KPD posing as terminal key)', reply: 'E_KPD(PAN)', learns: 'E_KPD(PAN), which decimalises into the customer PIN', blocked: 'rejected: E_KM(KPD) is under a different master key than terminal keys, so it is not accepted as a terminal key' },
  { call: 'decimalise E_KPD(PAN) offline', reply: 'customer PIN', learns: 'the PIN of the chosen account' },
]

/** Index of the first blocked step when the fix is on, or -1 if the attack runs through. */
export const blockedAt = (s: Scenario, fixed: boolean) => (fixed ? trace(s).findIndex((m) => m.blocked && m.blocked.startsWith('rejected')) : -1)
