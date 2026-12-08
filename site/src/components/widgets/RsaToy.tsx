import { useMemo, useState } from 'react'
import { Explain, Field, Lede, inputCls, Stat, TryThis, Widget } from '../ui/Widget.tsx'

const isPrime = (n: bigint) => {
  if (n < 2n) return false
  for (let i = 2n; i * i <= n; i++) if (n % i === 0n) return false
  return true
}
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))
export function modPow(b: bigint, e: bigint, m: bigint): bigint {
  let r = 1n
  b %= m
  while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n }
  return r
}
/** Extended Euclid on (a, b); returns steps and Bezout coefficients. */
export function egcd(a: bigint, b: bigint) {
  const steps: { q: bigint; r: bigint; s: bigint; t: bigint }[] = []
  let [r0, r1, s0, s1, t0, t1] = [a, b, 1n, 0n, 0n, 1n]
  while (r1 !== 0n) {
    const q = r0 / r1
    ;[r0, r1] = [r1, r0 - q * r1]
    ;[s0, s1] = [s1, s0 - q * s1]
    ;[t0, t1] = [t1, t0 - q * t1]
    steps.push({ q, r: r1, s: s1, t: t1 })
  }
  return { g: r0, x: s0, y: t0, steps }
}
const big = (s: string) => { try { return BigInt(s.trim() || '0') } catch { return 0n } }

function ModExp({ b, e, m }: { b: bigint; e: bigint; m: bigint }) {
  const bits = e.toString(2)
  let r = 1n
  const rows = [...bits].map((bit) => {
    r = (r * r) % m
    const sq = r
    if (bit === '1') r = (r * b) % m
    return { bit, sq, r }
  })
  return (
    <details className="mt-1 text-xs">
      <summary className="cursor-pointer text-accent">Show square-and-multiply: {b.toString()}^{e.toString()} mod {m.toString()} (exponent {bits}₂)</summary>
      <table className="mt-1 font-mono tabular-nums"><tbody>
        {rows.map((x, i) => <tr key={i}><td className="pr-3">bit {x.bit}</td><td className="pr-3">square → {x.sq.toString()}</td><td>{x.bit === '1' ? `multiply by ${b} → ${x.r}` : 'no multiply'}</td></tr>)}
      </tbody></table>
    </details>
  )
}

export function RsaToy() {
  const [p, setP] = useState('61'), [q, setQ] = useState('53'), [e, setE] = useState('17'), [m, setM] = useState('65')
  const set = (a: string, b: string, c: string, d: string) => { setP(a); setQ(b); setE(c); setM(d) }
  const P = big(p), Q = big(q), E = big(e), M = big(m)
  const errs: string[] = []
  if (P > 100000n || Q > 100000n) errs.push('Keep primes below 100000 for the demo.')
  else {
    if (!isPrime(P)) errs.push(`p = ${p} is not prime.`)
    if (!isPrime(Q)) errs.push(`q = ${q} is not prime.`)
    if (P === Q) errs.push('p and q must differ.')
  }
  const ok = errs.length === 0
  const n = P * Q, phi = (P - 1n) * (Q - 1n)
  if (ok && (E <= 1n || E >= phi || gcd(E, phi) !== 1n)) errs.push(`e must satisfy 1 < e < φ(n) and gcd(e, φ(n)) = 1 (gcd(${e}, ${phi}) = ${gcd(E, phi)}).`)
  const good = errs.length === 0
  const eg = useMemo(() => (good ? egcd(E, phi) : null), [good, E, phi])
  const d = eg ? ((eg.x % phi) + phi) % phi : 0n
  const msgOk = good && M >= 0n && M < n
  const c = msgOk ? modPow(M, E, n) : 0n
  const back = msgOk ? modPow(c, d, n) : 0n
  const sig = msgOk ? modPow(M, d, n) : 0n
  const ver = msgOk ? modPow(sig, E, n) : 0n
  const noWrap = msgOk && M ** E < n

  return (
    <Widget title="Textbook RSA with small numbers">
      <Lede>Choose two small primes, a public exponent e and a message m. The widget derives n, φ(n) and d, then encrypts, decrypts, signs and verifies, with the arithmetic shown. Toy sizes only: real moduli have 2048+ bits.</Lede>
      <TryThis items={[
        { label: 'Chapter example (61, 53, e = 17)', onClick: () => set('61', '53', '17', '65'), active: p === '61' && q === '53' && e === '17' && m === '65' },
        { label: 'Handbook example (29, 41, e = 487)', onClick: () => set('29', '41', '487', '74'), active: p === '29' && q === '41' && e === '487' && m === '74' },
        { label: 'Small e attack: e = 3, small m', onClick: () => set('59', '53', '3', '10'), active: e === '3' && m === '10' },
        { label: 'Broken input: p not prime', onClick: () => set('60', '53', '17', '65'), active: p === '60' },
      ]} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="prime p"><input className={inputCls} inputMode="numeric" value={p} onChange={(x) => setP(x.target.value)} /></Field>
        <Field label="prime q"><input className={inputCls} inputMode="numeric" value={q} onChange={(x) => setQ(x.target.value)} /></Field>
        <Field label="public exponent e"><input className={inputCls} inputMode="numeric" value={e} onChange={(x) => setE(x.target.value)} /></Field>
        <Field label="message m (0 ≤ m < n)"><input className={inputCls} inputMode="numeric" value={m} onChange={(x) => setM(x.target.value)} /></Field>
      </div>
      {errs.length > 0 && <ul className="mt-3 rounded-md border-l-2 border-bad bg-bad/5 px-3 py-2 text-xs text-bad">{errs.map((x) => <li key={x}>{x}</li>)}</ul>}
      {ok && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Stat label="modulus n = p·q (public)" value={n.toString()} />
          <Stat label="φ(n) = (p−1)(q−1) (secret)" value={phi.toString()} />
          {good && <Stat label="private exponent d = e⁻¹ mod φ(n)" value={d.toString()} sub={`e·d mod φ(n) = ${(E * d) % phi}`} />}
        </div>
      )}
      {eg && (
        <details className="mt-3 text-xs">
          <summary className="cursor-pointer text-accent">Show extended Euclid for gcd(e, φ(n))</summary>
          <table className="mt-1 font-mono tabular-nums"><thead><tr className="text-muted"><th className="pr-3 text-left">quotient</th><th className="pr-3 text-left">remainder</th><th className="pr-3 text-left">s</th><th className="text-left">t</th></tr></thead>
            <tbody>{eg.steps.map((s, i) => <tr key={i}><td className="pr-3">{s.q.toString()}</td><td className="pr-3">{s.r.toString()}</td><td className="pr-3">{s.s.toString()}</td><td>{s.t.toString()}</td></tr>)}</tbody></table>
          <p className="mt-1">gcd = {eg.g.toString()} = {eg.x.toString()}·e + {eg.y.toString()}·φ(n), so d = {eg.x.toString()} mod φ(n) = {d.toString()}.</p>
        </details>
      )}
      {good && !msgOk && <p className="mt-3 text-xs text-bad">Message must satisfy 0 ≤ m &lt; n = {n.toString()}.</p>}
      {msgOk && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-line p-3">
            <h5 className="mb-1 font-semibold">Encrypt with (n, e), decrypt with d</h5>
            <p className="font-mono text-xs tabular-nums">c = m^e mod n = {m}^{e} mod {n.toString()} = {c.toString()}</p>
            <ModExp b={M} e={E} m={n} />
            <p className="mt-2 font-mono text-xs tabular-nums">m′ = c^d mod n = {c.toString()}^{d.toString()} mod {n.toString()} = {back.toString()} {back === M ? '= m' : '≠ m'}</p>
            <ModExp b={c} e={d} m={n} />
          </div>
          <div className="rounded-md border border-line p-3">
            <h5 className="mb-1 font-semibold">Sign with d, verify with e (no hashing, no padding)</h5>
            <p className="font-mono text-xs tabular-nums">s = m^d mod n = {sig.toString()}</p>
            <p className="mt-2 font-mono text-xs tabular-nums">s^e mod n = {ver.toString()} {ver === M ? '= m: signature valid' : '≠ m'}</p>
          </div>
        </div>
      )}
      {msgOk ? (
        <Explain tone={noWrap ? 'bad' : back === M ? 'good' : 'neutral'} title={noWrap ? `Small e attack: m^e = ${(M ** E).toString()} is smaller than n, so no reduction happened.` : `Decryption recovers m = ${back.toString()}.`}>
          φ(n) = ({p} − 1)({q} − 1) = {phi.toString()}. Since e·d = {(E * d).toString()} = {((E * d) / phi).toString()}·{phi.toString()} + 1, we have m^(ed) ≡ m (mod n) and decryption undoes encryption.{' '}
          {noWrap ? `Here c = m^e as plain integers (${c.toString()}), so anyone can take the e-th root without knowing d. This is why textbook RSA needs padding when e is small.` : `Textbook RSA is deterministic: the same m always gives c = ${c.toString()}. Real RSA adds OAEP padding for encryption and PSS for signatures.`}
        </Explain>
      ) : (
        <Explain title="Fix the inputs above to see the computation.">RSA needs two distinct primes p and q, an exponent e coprime to φ(n) and a message below n.</Explain>
      )}
    </Widget>
  )
}
