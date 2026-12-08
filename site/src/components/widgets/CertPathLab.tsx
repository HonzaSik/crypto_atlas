import { useState } from 'react'
import { Explain, Legend, Lede, TryThis, Widget } from '../ui/Widget.tsx'
import { CHECKS, type Cert, type Fault, validate } from './certPathLogic.ts'

const HOST = 'www.example.com'
const L: Record<Fault, string> = {
  badSig: 'signature does not verify',
  expired: 'outside validity period',
  revoked: 'revoked (CRL / OCSP)',
  wrongIssuer: 'issuer name does not match previous subject',
  notCA: 'basicConstraints missing or cA = false',
  noKeyCertSign: 'keyUsage forbids signing certificates',
  pathLen0: 'pathLenConstraint = 0',
  unknownCritical: 'unknown critical extension',
  wrongHost: `hostname ${HOST} not in SAN`,
  noServerAuth: 'keyUsage does not allow this use',
}
const CA_F: Fault[] = ['badSig', 'expired', 'revoked', 'wrongIssuer', 'notCA', 'noKeyCertSign', 'unknownCritical']
const LEAF_F: Fault[] = ['badSig', 'expired', 'revoked', 'wrongIssuer', 'noServerAuth', 'unknownCritical', 'wrongHost']
const BASE = [
  { subject: 'Intermediate CA 1', short: 'Int 1', issuer: 'Root CA', isCA: true, fs: [...CA_F, 'pathLen0' as Fault] },
  { subject: 'Intermediate CA 2', short: 'Int 2', issuer: 'Intermediate CA 1', isCA: true, fs: CA_F },
  { subject: HOST, short: 'Leaf', issuer: 'Intermediate CA 2', isCA: false, fs: LEAF_F },
]

// Plain-language reason each check exists (shown when it rejects the path).
const WHY: Record<string, string> = {
  signature: 'the issuer’s public key must verify the signature, otherwise anyone could have forged this certificate',
  validity: 'the current time must lie inside notBefore and notAfter',
  revocation: 'the issuer has withdrawn this certificate (CRL or OCSP), so its key may be compromised',
  'name chaining': 'the issuer field must equal the subject of the previous certificate, otherwise the chain is not a chain',
  'basicConstraints / pathLen': 'only CA certificates (cA = true) may issue certificates, and pathLenConstraint limits how many CAs may follow',
  keyUsage: 'the key is not permitted for this purpose (a CA key must allow keyCertSign; the leaf key must fit the TLS use)',
  'critical extensions': 'a critical extension the validator does not understand must cause rejection',
}

const key = (o: Record<string, boolean>) => Object.keys(o).filter((k) => o[k]).sort().join()
const mk = (...ks: string[]) => Object.fromEntries(ks.map((k) => [k, true]))
const PRESETS: { label: string; on: Record<string, boolean> }[] = [
  { label: 'Valid path', on: {} },
  { label: 'Expired intermediate', on: mk('1:expired') },
  { label: 'Hostname mismatch', on: mk('2:wrongHost') },
  { label: 'Intermediate is not a CA', on: mk('1:notCA') },
  { label: 'pathLen = 0 on Int 1', on: mk('0:pathLen0') },
  { label: 'Two defects: first one wins', on: mk('0:revoked', '2:expired') },
]

export function CertPathLab() {
  const [on, setOn] = useState<Record<string, boolean>>(PRESETS[1].on)
  const toggle = (k: string) => setOn((o) => ({ ...o, [k]: !o[k] }))
  const path: Cert[] = BASE.map((c, i) => ({ subject: c.subject, issuer: c.issuer, isCA: c.isCA, faults: c.fs.filter((f) => on[`${i}:${f}`]) }))
  const r = validate('Root CA', path, HOST)
  const nDefects = Object.values(on).filter(Boolean).length
  const cell = (v: string | null) => (v === 'ok' ? 'text-good' : v === 'fail' ? 'text-bad' : 'text-muted')

  return (
    <Widget title="Certification path validation lab">
      <Lede>The validator starts at the preinstalled trust anchor and checks each certificate in turn, top to bottom. Tick a defect on any certificate and watch which check rejects the path, and where it stops. Name constraints and policies are not modelled.</Lede>
      <TryThis items={PRESETS.map((p) => ({ label: p.label, onClick: () => setOn(p.on), active: key(on) === key(p.on) }))} />
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <ol className="relative space-y-0">
            <li className="rounded-md border border-line bg-sunken px-3 py-2 text-sm">
              <span className="font-display">Root CA</span> <span className="text-xs text-muted">trust anchor, preinstalled, not part of the path</span>
            </li>
            {BASE.map((c, i) => {
              const bad = r.failed?.cert === i
              const reached = !r.failed || r.failed.cert >= i
              return (
                <li key={i} className="relative pl-5">
                  <span aria-hidden className="absolute left-2 top-0 h-3 w-px bg-line" />
                  <span aria-hidden className="absolute left-2 top-3 h-3 w-px bg-line" />
                  <fieldset className={`mt-3 rounded-md border p-3 ${bad ? 'border-bad bg-bad/5' : 'border-line'} ${reached ? '' : 'opacity-60'}`}>
                    <legend className="px-1 font-mono text-sm">{c.subject}</legend>
                    <div className="mb-2 text-xs text-muted">issued by {c.issuer}; {c.isCA ? 'CA certificate' : 'end-entity certificate'}</div>
                    <div className="grid gap-x-3 gap-y-1.5 sm:grid-cols-2">
                      {c.fs.map((f) => (
                        <label key={f} className="flex items-start gap-2 text-xs">
                          <input type="checkbox" className="mt-0.5 accent-[var(--color-accent)]" checked={!!on[`${i}:${f}`]} onChange={() => toggle(`${i}:${f}`)} />
                          <span>{L[f]}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </li>
              )
            })}
          </ol>
          <button type="button" className="mt-3 rounded-md border border-line px-3 py-1.5 text-xs transition hover:bg-sunken disabled:opacity-40" disabled={!nDefects} onClick={() => setOn({})}>Clear all defects</button>
        </div>

        <div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <caption className="sr-only">Result of each check for each certificate</caption>
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="py-1.5 pr-2 font-medium">Check</th>
                  {BASE.map((b, i) => <th key={i} className="px-2 py-1.5 font-medium">{b.short}</th>)}
                </tr>
              </thead>
              <tbody>
                {CHECKS.map((ch, j) => (
                  <tr key={ch} className="border-b border-line">
                    <td className="py-1.5 pr-2">{ch}</td>
                    {r.grid.map((row, i) => (
                      <td key={i} className={`px-2 py-1.5 font-mono ${cell(row[j])} ${r.failed?.cert === i && row[j] === 'fail' ? 'bg-bad/10' : ''}`}>
                        {row[j] === 'ok' ? 'pass' : row[j] === 'fail' ? 'FAIL' : 'not run'}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="py-1.5 pr-2">hostname (application)</td>
                  <td /><td />
                  <td className={`px-2 py-1.5 font-mono ${cell(r.hostOk === null ? null : r.hostOk ? 'ok' : 'fail')} ${r.hostOk === false ? 'bg-bad/10' : ''}`}>{r.hostOk === null ? 'not run' : r.hostOk ? 'pass' : 'FAIL'}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <Legend items={[{ label: 'pass', swatch: 'bg-good' }, { label: 'FAIL: validation stops here', swatch: 'bg-bad' }, { label: 'not run (an earlier check failed)', swatch: 'bg-muted' }]} />
        </div>
      </div>
      {r.valid ? (
        <Explain tone="good" title="Path accepted">Every certificate passed every check, so the public key in the leaf is trusted for {HOST}. Trust flows from the root: each signature vouches for the next key.</Explain>
      ) : (
        <Explain tone="bad" title={`Path rejected at ${BASE[r.failed!.cert].subject}`}>
          {r.hostOk === false
            ? <>The chain itself is fine, but the application-level check fails: {HOST} is not listed in the leaf’s subjectAltName. A valid certificate for another name proves nothing about this server.</>
            : <>Check “{r.failed!.check}” failed: {WHY[r.failed!.check]}.{r.failed!.check === 'basicConstraints / pathLen' && on['0:pathLen0'] && ' Per RFC 5280 a pathLenConstraint violation is detected when the next CA certificate is processed; this lab reports it on the certificate that carries the constraint.'}</>}
          {' '}The validator stops at the first failure{nDefects > 1 ? <>, so the other {nDefects - 1} defect{nDefects > 2 ? 's are' : ' is'} never reached</> : ''}.
        </Explain>
      )}
    </Widget>
  )
}
