import { useState } from 'react'
import { Explain, Field, Legend, Lede, Stat, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { type Pt, addInfo, doubleAndAdd, inv, mod, multiples, points } from './ecPointLogic.ts'

const PRESETS = [
  { id: 'z11', label: 'Y² = X³ + X + 6 over Z11 (chapter example)', p: 11, a: 1, b: 6 },
  { id: 'z23', label: 'Y² = X³ + X + 4 over Z23 (chapter example)', p: 23, a: 1, b: 4 },
  { id: 'z17', label: 'Y² = X³ + 2X + 2 over Z17 (toy)', p: 17, a: 2, b: 2 },
]
const fmt = (P: Pt) => (P ? `(${P[0]}, ${P[1]})` : '∞')
const find = (pts: [number, number][], x: number, y: number) => Math.max(0, pts.findIndex((q) => q[0] === x && q[1] === y))

export function EcPointLab() {
  const [pre, setPre] = useState('z11')
  const [pi, setPi] = useState(0) // (2,4) in the point order of Z11
  const [qi, setQi] = useState(2) // (3,5)
  const [k, setK] = useState(7)
  const cv = PRESETS.find((x) => x.id === pre)!
  const pts = points(cv)
  const P = pts[pi % pts.length], Q = pts[qi % pts.length]
  const info = addInfo(cv, P, Q)
  const mult = multiples(cv, P) // mult[j-1] = jP
  const order = mult.length // jP = infinity at j = order (P generates a subgroup)
  const multIdx = new Map<string, number>()
  mult.forEach((m, j) => { if (m) multIdx.set(m.join(','), j + 1) })
  const kk = Math.min(k, 63)
  const trace = doubleAndAdd(cv, P, kk)
  const S = 12, pad = 22, W = pad + cv.p * S + 6
  const px = (x: number) => pad + x * S + S / 2
  const py = (y: number) => 6 + (cv.p - 1 - y) * S + S / 2
  const role = (x: number, y: number) => (P[0] === x && P[1] === y ? 'P' : Q[0] === x && Q[1] === y ? 'Q' : info.r && info.r[0] === x && info.r[1] === y ? 'R' : '')
  const negP: Pt = [P[0], mod(-P[1], cv.p)]
  const setCurve = (id: string) => { setPre(id); setPi(0); setQi(2) }
  const preset = (id: string, p: [number, number], q: [number, number], kv = k) => {
    const c = PRESETS.find((x) => x.id === id)!
    const ps = points(c)
    setPre(id); setPi(find(ps, ...p)); setQi(find(ps, ...q)); setK(kv)
  }

  return (
    <Widget title="Point addition on a small elliptic curve">
      <Lede>Points on a curve mod p form a group: P + Q is defined by a formula, not by a picture. Choose P and Q and read the formula evaluated step by step below, then see the multiples kP.</Lede>
      <TryThis items={[
        { label: 'Addition (2,4) + (3,5)', onClick: () => preset('z11', [2, 4], [3, 5]), active: pre === 'z11' && P[0] === 2 && P[1] === 4 && Q[0] === 3 && Q[1] === 5 },
        { label: 'Point doubling 2·(2,4)', onClick: () => preset('z11', [2, 4], [2, 4]), active: pre === 'z11' && info.kind === 'double' && P[0] === 2 && P[1] === 4 },
        { label: 'Inverse: P + (−P) = ∞', onClick: () => preset('z11', [2, 4], [2, 7]), active: info.kind === 'inverse' },
        { label: 'Scalar 26·(0,2) on Z23', onClick: () => preset('z23', [0, 2], [13, 12], 26), active: pre === 'z23' && kk === 26 && P[0] === 0 && P[1] === 2 },
      ]} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Curve (toy primes)"><select className={inputCls} value={pre} onChange={(e) => setCurve(e.target.value)}>{PRESETS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Field>
        <Field label="Point P"><select className={inputCls} value={pi % pts.length} onChange={(e) => setPi(Number(e.target.value))}>{pts.map((q, i) => <option key={i} value={i}>{fmt(q)}</option>)}</select></Field>
        <Field label="Point Q"><select className={inputCls} value={qi % pts.length} onChange={(e) => setQi(Number(e.target.value))}>{pts.map((q, i) => <option key={i} value={i}>{fmt(q)}</option>)}</select></Field>
        <Stat label="Number of points #E" value={pts.length + 1} sub="including ∞; close to p (Hasse)" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div>
          <svg viewBox={`0 0 ${W} ${6 + cv.p * S + 16}`} className="w-full" role="img" aria-label={`Scatter plot of the points of the curve over Z${cv.p}; P, Q and P+Q are marked`}>
            <rect x={pad} y="6" width={cv.p * S} height={cv.p * S} className="fill-sunken" />
            {Array.from({ length: cv.p }, (_, i) => i % (cv.p > 12 ? 2 : 1) === 0 && (
              <g key={i}>
                <text x={px(i)} y={6 + cv.p * S + 11} textAnchor="middle" fontSize="7" className="fill-muted">{i}</text>
                <text x={pad - 4} y={py(i) + 2.5} textAnchor="end" fontSize="7" className="fill-muted">{i}</text>
              </g>
            ))}
            {pts.map(([x, y]) => {
              const r = role(x, y)
              const n = multIdx.get(`${x},${y}`)
              return (
                <g key={`${x},${y}`}>
                  <circle cx={px(x)} cy={py(y)} r={r ? 4.2 : 2.6} className={r === 'P' ? 'fill-accent' : r === 'Q' ? 'fill-gold' : r === 'R' ? 'fill-good' : 'fill-muted'} />
                  {r && <text x={px(x) + 5} y={py(y) - 4} fontSize="8" fontWeight="600" className="fill-fg">{r}</text>}
                  {n && !r && cv.p <= 23 && <text x={px(x) + 3} y={py(y) - 3} fontSize="5.5" className="fill-accent">{n}</text>}
                </g>
              )
            })}
          </svg>
          <p className="text-xs text-muted">Horizontal: x, vertical: y, both mod {cv.p}.</p>
          <Legend items={[
            { label: 'P', swatch: 'bg-accent' }, { label: 'Q', swatch: 'bg-gold' }, { label: 'R = P + Q', swatch: 'bg-good' }, { label: 'other curve points', swatch: 'bg-muted' },
          ]} />
          <p className="mt-1 text-xs text-muted">Small blue numbers j mark the point jP.</p>
        </div>

        <div className="space-y-3">
          <div className="rounded-md border border-line p-3 font-mono text-sm tabular-nums">
            <div className="mb-1 font-sans text-xs font-medium text-muted">P + Q mod {cv.p}, with P = {fmt(P)}, Q = {fmt(Q)}</div>
            {info.kind === 'inverse' && <div>x₁ = x₂ and y₁ = −y₂, so the line is vertical: P + Q = ∞</div>}
            {(info.kind === 'add' || info.kind === 'double') && (
              <>
                <div>λ = {info.kind === 'double' ? `(3·${P[0]}² + ${cv.a}) / (2·${P[1]})` : `(${Q[1]} − ${P[1]}) / (${Q[0]} − ${P[0]})`} = {info.kind === 'double' ? `${mod(3 * P[0] * P[0] + cv.a, cv.p)} · ${inv(2 * P[1], cv.p)}` : `${mod(Q[1] - P[1], cv.p)} · ${inv(Q[0] - P[0], cv.p)}`} ≡ {info.lambda}</div>
                <div>x₃ = λ² − x₁ − x₂ = {info.lambda}² − {P[0]} − {Q[0]} ≡ {info.r![0]}</div>
                <div>y₃ = λ(x₁ − x₃) − y₁ = {info.lambda}·({P[0]} − {info.r![0]}) − {P[1]} ≡ {info.r![1]}</div>
              </>
            )}
            <div className="mt-1 font-sans text-base font-semibold text-good">{info.kind === 'double' ? 'Doubling: ' : ''}P + Q = {fmt(info.r)}</div>
          </div>

          <div className="rounded-md border border-line p-3">
            <div className="mb-1 text-xs font-medium text-muted">Multiples of P = {fmt(P)}</div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-xs tabular-nums">
              {mult.map((m, j) => <span key={j} className={m === null ? 'text-gold' : ''}>{j + 1}P={fmt(m)}</span>)}
            </div>
            <div className="mt-1 text-xs text-muted">The list reaches ∞ after {order} steps: {order} is the order of P. If #E is prime, every P ≠ ∞ has that order.</div>
          </div>

          <div className="rounded-md border border-line p-3">
            <Field label={`Scalar k = ${kk} (binary ${kk.toString(2)})`}><input type="range" min={2} max={Math.max(order + 2, 30)} value={kk} onChange={(e) => setK(Number(e.target.value))} /></Field>
            <div className="mt-2 flex flex-wrap gap-1 font-mono text-xs tabular-nums">
              {trace.map((t, i) => <span key={i} className="rounded-md border border-line px-1.5 py-0.5">bit {t.bit}: {t.bit ? 'double, add P' : 'double'} → {fmt(t.after)}</span>)}
            </div>
          </div>
        </div>
      </div>

      <Explain tone={info.kind === 'inverse' ? 'bad' : 'neutral'} title={info.kind === 'inverse' ? 'Q is the inverse of P, the sum is the point at infinity.' : info.kind === 'double' ? `P = Q: the tangent formula doubles the point, 2P = ${fmt(info.r)}.` : `The chord through P and Q gives P + Q = ${fmt(info.r)}.`}>
        {info.kind === 'double' ? 'With P = Q the slope λ comes from the tangent, (3x₁² + a) / 2y₁.' : info.kind === 'add' ? 'The slope λ of the line through P and Q is computed mod p with a modular inverse; then x₃ and y₃ follow.' : `Points with the same x and opposite y cancel; −P = ${fmt(negP)}.`} The result is again a point of E, which is why the points form a group.
        {' '}Scalar part: double-and-add reads k = {kk} = {kk.toString(2)}₂ from the top bit, doubling at each bit and adding P when the bit is 1, so {kk}·P = {fmt(trace.at(-1)!.after)} takes {trace.length} doublings instead of {kk - 1} additions.
      </Explain>
    </Widget>
  )
}
