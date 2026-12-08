/* PKCS#11 wrap/decrypt and encrypt/unwrap key-separation attacks (Clulow 2003), symbolic (no cipher simulated). */
export type Cfg = {
  kWrap: boolean; kDecrypt: boolean; kEncrypt: boolean; kUnwrap: boolean // attributes of key K
  sSensitive: boolean; sExtractable: boolean; sWrapWithTrusted: boolean; kTrusted: boolean // target key S, trust flags
  separation: boolean // fix: token refuses key-management role + data role on one key
}
export type Attack = 'wrapDecrypt' | 'encryptUnwrap'
export type Step = { call: string; ok: boolean; result: string }
export type Outcome = { steps: Step[]; leaked: boolean; summary: string }

export function run(c: Cfg, attack: Attack): Outcome {
  const steps: Step[] = []
  const mgmt = c.kWrap || c.kUnwrap, data = c.kDecrypt || c.kEncrypt
  const gen: Step = c.separation && mgmt && data
    ? { call: 'C_GenerateKey / C_SetAttributeValue (K)', ok: false, result: 'rejected: a key may not have both a key-management role and a data role' }
    : { call: 'C_GenerateKey / C_SetAttributeValue (K)', ok: true, result: 'handle hK created with the chosen attributes' }
  steps.push(gen)
  if (!gen.ok) return { steps, leaked: false, summary: 'Blocked at key creation by key separation.' }
  if (attack === 'wrapDecrypt') {
    const trustedBlock = c.sWrapWithTrusted && !c.kTrusted
    const w: Step = !c.kWrap ? { call: 'C_WrapKey(hK, hS)', ok: false, result: 'refused: K lacks CKA_WRAP' }
      : !c.sExtractable ? { call: 'C_WrapKey(hK, hS)', ok: false, result: 'refused: S is not CKA_EXTRACTABLE' }
      : trustedBlock ? { call: 'C_WrapKey(hK, hS)', ok: false, result: 'refused: S is CKA_WRAP_WITH_TRUSTED and K is not CKA_TRUSTED' }
      : { call: 'C_WrapKey(hK, hS)', ok: true, result: 'c = E_K(S) (allowed even though S is sensitive)' }
    steps.push(w)
    if (!w.ok) return { steps, leaked: false, summary: 'Blocked at C_WrapKey.' }
    const d: Step = c.kDecrypt ? { call: 'C_Decrypt(hK, c)', ok: true, result: 'S in plaintext: c looks like ordinary data' } : { call: 'C_Decrypt(hK, c)', ok: false, result: 'refused: K lacks CKA_DECRYPT' }
    steps.push(d)
    return { steps, leaked: d.ok, summary: d.ok ? 'CKA_SENSITIVE of S is defeated.' : 'Blocked at C_Decrypt.' }
  }
  const e: Step = c.kEncrypt ? { call: 'C_Encrypt(hK, k\')', ok: true, result: 'c = E_K(k\') for a key value k\' the attacker chose' } : { call: 'C_Encrypt(hK, k\')', ok: false, result: 'refused: K lacks CKA_ENCRYPT' }
  steps.push(e)
  if (!e.ok) return { steps, leaked: false, summary: 'Blocked at C_Encrypt.' }
  const u: Step = c.kUnwrap ? { call: 'C_UnwrapKey(hK, c)', ok: true, result: 'new key object whose value the attacker knows' } : { call: 'C_UnwrapKey(hK, c)', ok: false, result: 'refused: K lacks CKA_UNWRAP' }
  steps.push(u)
  return { steps, leaked: u.ok, summary: u.ok ? 'The attacker now holds a key with a known value inside the token.' : 'Blocked at C_UnwrapKey.' }
}
