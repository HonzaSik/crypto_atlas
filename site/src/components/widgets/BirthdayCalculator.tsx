import { useState } from 'react'
import { Explain, Field, Legend, Lede, Stat, TryThis, Widget } from '../ui/Widget.tsx'

/** p = 1 - exp(-k(k-1)/2^(n+1)); k given as log2. expm1 keeps precision for tiny p. */
export const collisionProb = (n: number, log2k: number) => -Math.expm1(-(2 ** (2 * log2k - n - 1)))

const fmtP = (p: number) => (p < 1e-4 ? p.toExponential(2) : p > 0.9999 ? '≈ 1' : `${(p * 100).toFixed(p < 0.01 ? 3 : 1)} %`)

export function BirthdayCalculator() {
  const [n, setN] = useState(64)
  const [x0, setX] = useState(32)
  const x = Math.min(x0, n + 1, 130)
  const p = collisionProb(n, x)
  const k50 = (n + 1) / 2 + Math.log2(Math.sqrt(Math.LN2)) // log2 k with p = 0.5
  const set = (nn: number, xx: number) => { setN(nn); setX(xx) }
  const W = 360, H = 140, L = 30
  const X = (lx: number) => L + (lx / n) * (W - L)
  const pts = Array.from({ length: 81 }, (_, i) => {
    const lx = (i / 80) * n
    return `${X(lx)},${H - collisionProb(n, lx) * H}`
  }).join(' ')
  const mx = X(Math.min(x, n))
  const my = H - p * H
  const e = 2 * x - n - 1

  return (
    <Widget title="Birthday bound">
      <Lede>An n-bit hash has 2^n possible outputs, yet a collision shows up after only about 2^(n/2) samples. Drag the samples slider and watch the probability jump near the 50 % line.</Lede>
      <TryThis items={[
        { label: '32-bit hash, 2^16 samples', onClick: () => set(32, 16), active: n === 32 && x === 16 },
        { label: '64-bit hash, 2^32 samples', onClick: () => set(64, 32), active: n === 64 && x === 32 },
        { label: 'SHA-256, 2^128 samples', onClick: () => set(256, 128), active: n === 256 && x === 128 },
        { label: 'SHA-256, 2^64 samples', onClick: () => set(256, 64), active: n === 256 && x === 64 },
      ]} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`Output size n = ${n} bits`}><input type="range" min={8} max={256} value={n} onChange={(e) => setN(Number(e.target.value))} /></Field>
        <Field label={`Samples hashed k = 2^${x}`}><input type="range" min={1} max={Math.min(n + 1, 130)} value={x} onChange={(e) => setX(Number(e.target.value))} /></Field>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Collision probability" value={fmtP(p)} sub="p ≈ 1 − exp(−k² / 2^(n+1))" />
        <Stat label="Samples for p = 50 %" value={`≈ 2^${k50.toFixed(2)}`} sub="≈ 1.18 · 2^(n/2)" />
        <Stat label="Generic collision / preimage cost" value={`2^${n / 2} / 2^${n}`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H + 28}`} className="mt-4 w-full" role="img" aria-label="Collision probability against log2 of the number of samples">
        <rect x={L} y="0" width={W - L} height={H} className="fill-sunken" />
        <line x1={L} x2={W} y1={H / 2} y2={H / 2} className="stroke-line" strokeDasharray="2 3" />
        <polyline points={pts} fill="none" className="stroke-accent" strokeWidth="2" />
        <line x1={mx} x2={mx} y1="0" y2={H} className="stroke-gold" strokeDasharray="4 3" />
        <circle cx={mx} cy={my} r="3.5" className="fill-gold" />
        {[0, 0.5, 1].map((v) => <text key={v} x={L - 4} y={H - v * H + (v === 1 ? 8 : v === 0 ? 0 : 3)} textAnchor="end" className="fill-muted" fontSize="9">{v * 100}%</text>)}
        <text x={L} y={H + 14} className="fill-muted" fontSize="10">k = 2^0</text>
        <text x={W} y={H + 14} textAnchor="end" className="fill-muted" fontSize="10">k = 2^{n}</text>
        <text x={(L + W) / 2} y={H + 26} textAnchor="middle" className="fill-muted" fontSize="10">number of samples k (log scale) →</text>
        <text x={X(Math.min(k50, n)) } y="11" textAnchor={k50 > n * 0.7 ? 'end' : 'start'} dx={k50 > n * 0.7 ? -4 : 4} className="fill-muted" fontSize="9">p = 50 % at 2^{k50.toFixed(1)}</text>
      </svg>
      <Legend items={[{ label: 'collision probability as k grows', swatch: 'bg-accent' }, { label: `your choice k = 2^${x}`, swatch: 'bg-gold' }]} />
      <Explain tone={p > 0.5 ? 'bad' : 'neutral'} title={`With k = 2^${x} samples of an ${n}-bit hash, a collision has probability ${fmtP(p)}.`}>
        Exponent of the formula: k² / 2^(n+1) = 2^(2·{x} − {n} − 1) = 2^{e}, so p ≈ 1 − exp(−2^{e}).{' '}
        {x < n / 2 - 1 ? `Far below 2^(n/2) = 2^${n / 2}: collisions are very unlikely.` : x > n / 2 + 2 ? `Well above 2^(n/2) = 2^${n / 2}: a collision is almost certain.` : `Near 2^(n/2) = 2^${n / 2}: this is the birthday bound, the point where collisions become likely.`} Finding a preimage of a given hash still needs about 2^{n} work.
      </Explain>
    </Widget>
  )
}
