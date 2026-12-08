import { useState } from 'react'
import { Explain, Field, Lede, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { modPow } from './RsaToy.tsx'

const isPrime = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true }

function Party({ name, secret, sName, sends, sendsLine, key_, keyLine, tone }: { name: string; secret: number; sName: string; sends: string; sendsLine: string; key_: string; keyLine: string; tone: string }) {
  return (
    <div className={`rounded-md border p-3 font-mono text-xs tabular-nums ${tone}`}>
      <div className="mb-2 font-sans text-sm font-semibold">{name}</div>
      <div className="text-muted">secret {sName} = {secret}</div>
      <div className="mt-2 text-muted">public value sent</div>
      <div>{sendsLine} = <span className="text-sm font-semibold">{sends}</span></div>
      <div className="mt-2 text-muted">shared key computed</div>
      <div>{keyLine} = <span className="text-sm font-semibold">{key_}</span></div>
    </div>
  )
}

export function DiffieHellmanToy() {
  const [p, setP] = useState(23), [g, setG] = useState(5), [a, setA] = useState(6), [b, setB] = useState(15), [m, setM] = useState(13)
  const [mitm, setMitm] = useState(false)
  const set = (pp: number, gg: number, aa: number, bb: number, mm = m, mi = false) => { setP(pp); setG(gg); setA(aa); setB(bb); setM(mm); setMitm(mi) }
  const bad = p < 3 || p > 100000 || g < 2 || g >= p
  const P = BigInt(p)
  const pw = (x: number, y: number) => modPow(BigInt(x), BigInt(y), P)
  const A = pw(g, a), B = pw(g, b), M = pw(g, m)
  const sAB = pw(Number(B), a)
  const sBA = pw(Number(A), b)
  const sAM = pw(Number(M), a), sMA = pw(Number(A), m)
  const sBM = pw(Number(M), b), sMB = pw(Number(B), m)
  const num = (set: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => set(Math.max(0, Math.floor(Number(e.target.value) || 0)))
  // Eve's brute force: smallest x with g^x = A
  let eveX = 0
  if (!bad && p <= 100000) { let r = 1n; for (let x = 1; x < p; x++) { r = (r * BigInt(g)) % P; if (r === A) { eveX = x; break } } }

  return (
    <Widget title="Diffie–Hellman key agreement">
      <Lede>Alice and Bob each keep a secret exponent, exchange only g^secret mod p, and both arrive at the same key g^(ab). Switch on Mallory to see why this fails without authentication.</Lede>
      <TryThis items={[
        { label: 'Chapter toy (p = 23, g = 5)', onClick: () => set(23, 5, 6, 15), active: !mitm && p === 23 && g === 5 && a === 6 && b === 15 },
        { label: 'Handbook (p = 367, g = 6)', onClick: () => set(367, 6, 124, 293), active: !mitm && p === 367 },
        { label: 'Man-in-the-middle', onClick: () => set(23, 5, 6, 15, 13, true), active: mitm },
      ]} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Field label="prime p (public)"><input className={inputCls} type="number" min={3} value={p} onChange={num(setP)} /></Field>
        <Field label="generator g (public)"><input className={inputCls} type="number" min={2} value={g} onChange={num(setG)} /></Field>
        <Field label="Alice's secret a"><input className={inputCls} type="number" min={1} value={a} onChange={num(setA)} /></Field>
        <Field label="Bob's secret b"><input className={inputCls} type="number" min={1} value={b} onChange={num(setB)} /></Field>
        <Field label="Mallory's secret m"><input className={inputCls} type="number" min={1} value={m} onChange={num(setM)} disabled={!mitm} /></Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-xs"><input type="checkbox" checked={mitm} onChange={(e) => setMitm(e.target.checked)} /> Man-in-the-middle: Mallory replaces both public values with M = g^m mod p</label>
      {bad ? <p className="mt-3 rounded-md border-l-2 border-bad bg-bad/5 px-3 py-2 text-xs text-bad">Need 3 ≤ p ≤ 100000 (p should be prime) and 2 ≤ g &lt; p.</p> : (
        <>
          <div className={`mt-4 grid gap-3 ${mitm ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            <Party name="Alice" secret={a} sName="a" tone="border-line" sends={A.toString()} sendsLine={`A = ${g}^${a} mod ${p}`}
              key_={(mitm ? sAM : sAB).toString()} keyLine={mitm ? `M^a = ${M}^${a} mod ${p}` : `B^a = ${B}^${a} mod ${p}`} />
            {mitm && <Party name="Mallory" secret={m} sName="m" tone="border-bad" sends={M.toString()} sendsLine={`M = ${g}^${m} mod ${p}`}
              key_={`${sMA} with Alice, ${sMB} with Bob`} keyLine={`A^m, B^m`} />}
            <Party name="Bob" secret={b} sName="b" tone="border-line" sends={B.toString()} sendsLine={`B = ${g}^${b} mod ${p}`}
              key_={(mitm ? sBM : sBA).toString()} keyLine={mitm ? `M^b = ${M}^${b} mod ${p}` : `A^b = ${A}^${b} mod ${p}`} />
          </div>
          {!mitm ? (
            <Explain tone="good" title={sAB === sBA ? `Both sides get the key ${sAB}.` : 'The keys differ.'}>
              Alice computes B^a = (g^b)^a and Bob computes A^b = (g^a)^b; both equal g^(ab) mod p = {sAB.toString()}. An eavesdropper sees only p, g, A = {A.toString()} and B = {B.toString()}; to get the key she must solve a discrete logarithm.
              {' '}With this tiny p, brute force finds a = {eveX} (g^{eveX} = A) after at most {p - 1} tries; real primes have 2048+ bits (or use elliptic curves).{!isPrime(p) ? ' Note: p is not prime, so the group structure from the chapter does not apply.' : ''}
            </Explain>
          ) : (
            <Explain tone="bad" title="Alice and Bob each share a key with Mallory, not with each other.">
              Mallory swaps both public values for M = {M.toString()}. Alice's key {sAM.toString()} equals Mallory's A^m = {sMA.toString()}; Bob's key {sBM.toString()} equals Mallory's B^m = {sMB.toString()}. {sAM === sBM ? 'The two keys coincide here by chance, but Mallory still knows them. ' : 'The two keys differ, '}Mallory can decrypt, read and re-encrypt all traffic. Plain DH has no authentication; the public values must be signed or certified.
            </Explain>
          )}
        </>
      )}
    </Widget>
  )
}
