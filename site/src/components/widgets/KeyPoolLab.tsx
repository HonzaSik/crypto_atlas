import { useState } from 'react'
import { Explain, Field, Lede, Legend, Stat, TryThis, Widget } from '../ui/Widget.tsx'

/** Exact EG sharing probability 1 − C(P−k,k)/C(P,k), computed as a product in log space. */
export function pShare(P: number, k: number) {
  if (2 * k > P) return 1
  let ln = 0
  for (let i = 0; i < k; i++) ln += Math.log((P - k - i) / (P - i))
  return -Math.expm1(ln)
}

function ring(P: number, k: number) {
  const s = new Set<number>()
  while (s.size < k) s.add(Math.floor(Math.random() * P))
  return s
}

const PAIRS = 120

export function KeyPoolLab() {
  const [logP, setLogP] = useState(4) // pool 10^4
  const [k, setK] = useState(100)
  const [sim, setSim] = useState<boolean[] | null>(null)
  const P = Math.round(10 ** logP)
  const kk = Math.min(k, Math.floor(P / 2))
  const exact = pShare(P, kk)
  const approx = -Math.expm1(-(kk * kk) / P)
  const kMax = Math.min(Math.floor(P / 2), 400)
  const X0 = 40, X1 = 392, Y0 = 8, Y1 = 128
  const px = (x: number) => X0 + (x / kMax) * (X1 - X0)
  const py = (p: number) => Y1 - p * (Y1 - Y0)
  const pts = (fn: (x: number) => number) => Array.from({ length: 61 }, (_, i) => { const x = Math.round((i / 60) * kMax); return `${px(x)},${py(fn(x))}` }).join(' ')
  const curve = pts((x) => pShare(P, x))
  const approxCurve = pts((x) => -Math.expm1(-(x * x) / P))
  const reset = () => setSim(null)
  const preset = (lp: number, kv: number) => { setLogP(lp); setK(kv); reset() }
  const deploy = () => setSim(Array.from({ length: PAIRS }, () => { const a = ring(P, kk); for (const x of ring(P, kk)) if (a.has(x)) return true; return false }))
  const hit = sim ? sim.filter(Boolean).length : 0
  const pct = (v: number) => `${(v * 100).toFixed(1)} %`
  const at = (lp: number, kv: number) => logP === lp && kk === kv

  return (
    <Widget title="Eschenauer–Gligor key pre-distribution">
      <Lede>Every node is loaded with a ring of k keys drawn at random from a pool of P keys. Two neighbours can talk securely only if their rings overlap in at least one key. Change P and k and see how likely that is.</Lede>
      <TryThis items={[
        { label: 'Lecture numbers', onClick: () => preset(4, 100), active: at(4, 100) },
        { label: 'Ring too small', onClick: () => preset(4, 30), active: at(4, 30) },
        { label: 'Larger ring', onClick: () => preset(4, 200), active: at(4, 200) },
        { label: 'Pool ten times larger', onClick: () => preset(5, 100), active: at(5, 100) },
      ]} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`Key pool P = ${P.toLocaleString()} keys`}><input type="range" min={2} max={5} step={0.05} value={logP} onChange={(e) => { setLogP(Number(e.target.value)); reset() }} /></Field>
        <Field label={`Key ring k = ${kk} keys per node`}><input type="range" min={1} max={kMax} value={kk} onChange={(e) => { setK(Number(e.target.value)); reset() }} /></Field>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="p_share, exact" value={pct(exact)} sub="1 − C(P−k, k) / C(P, k)" />
        <Stat label="p_share, approximation" value={pct(approx)} sub="1 − e^(−k²/P), for k ≪ P" />
        <Stat label="Expected shared keys" value={(kk * kk / P).toFixed(2)} sub="k²/P" />
      </div>
      <svg viewBox="0 0 400 158" className="mt-4 w-full" role="img" aria-label={`Probability that two nodes share a key, against key ring size k, for pool P = ${P}. At k = ${kk} it is ${pct(exact)}.`}>
        <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} rx="4" className="fill-sunken" />
        {[0, 0.5, 1].map((v) => (
          <g key={v}><line x1={X0} x2={X1} y1={py(v)} y2={py(v)} className="stroke-line" strokeDasharray={v === 0.5 ? '2 3' : undefined} /><text x={X0 - 5} y={py(v) + 3} fontSize="9" textAnchor="end" className="fill-muted">{v * 100} %</text></g>
        ))}
        <polyline points={approxCurve} fill="none" className="stroke-muted" strokeWidth="1.5" strokeDasharray="4 3" />
        <polyline points={curve} fill="none" className="stroke-accent" strokeWidth="2" />
        <line x1={px(kk)} x2={px(kk)} y1={py(exact)} y2={Y1} className="stroke-gold" strokeDasharray="2 2" />
        <circle cx={px(kk)} cy={py(exact)} r="4.5" className="fill-gold" />
        <text x={Math.min(px(kk) + 8, X1 - 2)} y={Math.max(py(exact) - 8, Y0 + 9)} textAnchor={px(kk) > X1 - 70 ? 'end' : 'start'} fontSize="10" className="fill-fg">k = {kk}: {pct(exact)}</text>
        <text x={X0} y={Y1 + 14} fontSize="9" className="fill-muted">k = 0</text>
        <text x={X1} y={Y1 + 14} fontSize="9" textAnchor="end" className="fill-muted">k = {kMax}</text>
        <text x={(X0 + X1) / 2} y={Y1 + 26} fontSize="9" textAnchor="middle" className="fill-muted">key ring size k (keys per node)</text>
      </svg>
      <Legend items={[{ label: 'exact p_share', swatch: 'bg-accent' }, { label: 'approximation 1 − e^(−k²/P)', swatch: 'border-t-2 border-dashed border-muted' }, { label: 'your k', swatch: 'bg-gold' }]} />
      <Explain title={`Two neighbours share at least one key with probability ${pct(exact)}`}>
        <p>Fix node A&apos;s ring of {kk}. Node B draws {kk} keys from the same {P.toLocaleString()}. B misses A entirely only if all of B&apos;s keys come from the other {(P - kk).toLocaleString()}, which has probability C(P−k, k) / C(P, k) = {pct(1 - exact)}. So p_share = {pct(exact)}.</p>
        <p className="mt-1">The approximation 1 − e^(−k²/P) = 1 − e^(−{(kk * kk / P).toFixed(2)}) gives {pct(approx)}; it is close while k is small compared with P. On average the rings overlap in k²/P = {(kk * kk / P).toFixed(2)} keys.</p>
        <p className="mt-1">A pair with no shared key is not cut off: it sets up a key through a path of secure links. A larger k raises p_share but gives an attacker who captures one node more keys from the pool.</p>
      </Explain>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button onClick={deploy} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent transition active:scale-[0.97] motion-reduce:active:scale-100">Deploy {PAIRS} random neighbour pairs</button>
        {sim && <p className="text-xs tabular-nums text-muted"><b className="text-good">{hit}</b> of {PAIRS} pairs share a key ({((hit / PAIRS) * 100).toFixed(0)} % observed, {(exact * 100).toFixed(0)} % predicted). Different runs vary.</p>}
      </div>
      {sim && (
        <>
          <div className="mt-2 grid max-w-md grid-cols-[repeat(20,minmax(0,1fr))] gap-1" aria-label={`${hit} of ${PAIRS} pairs share a key`} role="img">
            {sim.map((s, i) => <span key={i} className={`aspect-square rounded-full motion-safe:animate-toast ${s ? 'bg-good' : 'bg-line'}`} style={{ animationDelay: `${i * 6}ms` }} />)}
          </div>
          <Legend items={[{ label: 'pair shares a key', swatch: 'bg-good' }, { label: 'no shared key (needs a path)', swatch: 'bg-line' }]} />
        </>
      )}
    </Widget>
  )
}
