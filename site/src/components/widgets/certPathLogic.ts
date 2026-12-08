// Simplified PKIX path validation (checks as listed in the chapter). Name constraints and policies are not modelled.
export type Fault = 'badSig' | 'expired' | 'revoked' | 'wrongIssuer' | 'notCA' | 'noKeyCertSign' | 'pathLen0' | 'unknownCritical' | 'wrongHost' | 'noServerAuth'
export type Cert = { subject: string; issuer: string; isCA: boolean; faults: Fault[] }
export const CHECKS = ['signature', 'validity', 'revocation', 'name chaining', 'basicConstraints / pathLen', 'keyUsage', 'critical extensions'] as const
export type Check = (typeof CHECKS)[number]
export type Cell = 'ok' | 'fail' | 'skipped'

/** Trust anchor is not part of the path. path[0] is issued by the anchor, last is the end-entity certificate. */
export function validate(anchorName: string, path: Cert[], host: string) {
  const grid: Cell[][] = path.map(() => CHECKS.map(() => 'skipped' as Cell))
  let failed: { cert: number; check: string } | null = null
  let prev = anchorName
  for (let i = 0; i < path.length && !failed; i++) {
    const c = path[i]
    const last = i === path.length - 1
    const has = (f: Fault) => c.faults.includes(f)
    const caBelow = path.slice(i + 1).some((x) => x.isCA)
    const res: boolean[] = [
      !has('badSig'),
      !has('expired'),
      !has('revoked'),
      !has('wrongIssuer') && c.issuer === prev,
      last ? true : c.isCA && !has('notCA') && !(has('pathLen0') && caBelow),
      last ? !has('noServerAuth') : !has('noKeyCertSign'),
      !has('unknownCritical'),
    ]
    for (let j = 0; j < res.length; j++) {
      grid[i][j] = res[j] ? 'ok' : 'fail'
      if (!res[j] && !failed) { failed = { cert: i, check: CHECKS[j] }; break }
    }
    prev = c.subject
  }
  let hostOk: boolean | null = null
  if (!failed) { hostOk = !path[path.length - 1].faults.includes('wrongHost'); if (!hostOk) failed = { cert: path.length - 1, check: `hostname ${host} not in certificate` } }
  return { grid, failed, hostOk, valid: !failed }
}
