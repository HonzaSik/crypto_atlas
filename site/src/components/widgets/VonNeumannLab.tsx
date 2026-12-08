import { useMemo, useState } from 'react'
import { Explain, Field, inputCls, Legend, Lede, Stat, TryThis, Widget } from '../ui/Widget.tsx'
import { frac1, genBits, vonNeumann } from './vonNeumannLogic.ts'

const pct = (x: number) => (Number.isNaN(x) ? 'n/a' : `${(100 * x).toFixed(1)} %`)

function Bar({ y, label, v }: { y: number; label: string; v: number }) {
  const w = Number.isNaN(v) ? 0 : v * 400
  return (
    <g>
      <text x="0" y={y + 12} className="fill-muted text-[11px]">{label}</text>
      <rect x="150" y={y} width="400" height="16" rx="4" className="fill-sunken stroke-line" />
      <rect x="150" y={y} width={w} height="16" rx="4" className="fill-accent transition-all" />
      <text x="560" y={y + 12} className="fill-fg font-mono text-[11px]">{pct(v)}</text>
    </g>
  )
}

export function VonNeumannLab() {
  const [p, setP] = useState(0.2)
  const [c, setC] = useState(0)
  const [n, setN] = useState(2000)
  const [seed, setSeed] = useState(1)
  const bits = useMemo(() => genBits(n, p, c, seed), [n, p, c, seed])
  const { pairs, out } = useMemo(() => vonNeumann(bits), [bits])
  const shown = pairs.slice(0, 48)
  const set = (pp: number, cc: number) => { setP(pp); setC(cc) }
  const raw = frac1(bits), o = frac1(out)
  const biasedOut = Math.abs(o - 0.5) > 0.05
  return (
    <Widget title="Von Neumann extractor: bias removed, correlation not">
      <Lede>The extractor reads the raw bits in pairs: 01 gives 0, 10 gives 1, and 00 or 11 are discarded. The source here is a simulated toy, not a real TRNG. Compare the share of 1s before and after.</Lede>
      <TryThis items={[
        { label: 'Biased, independent bits', onClick: () => set(0.2, 0), active: p === 0.2 && c === 0 },
        { label: 'Fair coin', onClick: () => set(0.5, 0), active: p === 0.5 && c === 0 },
        { label: 'Correlated bits', onClick: () => set(0.5, 0.6), active: p === 0.5 && c === 0.6 },
      ]} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label={`Bias p = Pr[bit = 1] = ${p.toFixed(2)}`}><input type="range" min={0.05} max={0.95} step={0.01} value={p} onChange={(e) => setP(Number(e.target.value))} /></Field>
        <Field label={`Dependence c = ${c.toFixed(2)} (0 = independent)`}><input type="range" min={0} max={0.9} step={0.05} value={c} onChange={(e) => setC(Number(e.target.value))} /></Field>
        <Field label="Input bits (count)"><select className={inputCls} value={n} onChange={(e) => setN(Number(e.target.value))}>{[200, 2000, 20000].map((v) => <option key={v}>{v}</option>)}</select></Field>
        <div className="flex items-end"><button type="button" className="rounded-md border border-line bg-bg px-3 py-1.5 transition hover:bg-sunken" onClick={() => setSeed((s) => s + 1)}>New random sample</button></div>
      </div>
      <p className="mt-2 text-xs text-muted">With probability c the second bit of a pair is the complement of the first; otherwise it is a fresh p-biased bit (a deliberately dependent toy source).</p>
      <div className="mt-4 flex flex-wrap gap-1 font-mono text-xs" role="img" aria-label="First pairs of raw bits (top) and the extractor output for each pair (bottom)">
        {shown.map((q, i) => (
          <span key={i} className={`flex flex-col items-center rounded-md border px-1.5 py-0.5 ${q.out === null ? 'border-line text-muted' : 'border-accent bg-accent-soft text-fg'}`}>
            <span>{q.a}{q.b}</span><span>{q.out === null ? '-' : q.out}</span>
          </span>
        ))}
        {pairs.length > shown.length && <span className="self-center text-muted">first {shown.length} of {pairs.length} pairs</span>}
      </div>
      <Legend items={[{ label: 'Pair kept: top = raw pair, bottom = output bit', swatch: 'bg-accent-soft border border-accent' }, { label: 'Pair discarded (00 or 11, shown as -)', swatch: 'border border-line' }]} />
      <svg viewBox="0 0 640 60" className="mt-4 w-full" role="img" aria-label="Fraction of ones in raw bits and in output bits">
        <Bar y={4} label="Raw bits: share of 1s" v={raw} />
        <Bar y={34} label="Output: share of 1s" v={o} />
        <line x1="350" x2="350" y1="0" y2="56" className="stroke-muted" strokeDasharray="3 3" />
      </svg>
      <p className="text-xs text-muted">Dashed line: 50 %, the share of 1s an unbiased source would give.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Stat label="Output bits (count)" value={out.length} sub={`${(out.length / n).toFixed(3)} per input bit`} />
        <Stat label="Expected yield (output bits per input bit)" value={c === 0 ? (p * (1 - p)).toFixed(3) : 'n/a'} sub="p(1 - p), independent bits only" />
        <Stat label="Output share of 1s" value={pct(o)} sub={c === 0 ? 'unbiased for independent bits' : 'not guaranteed for dependent bits'} />
      </div>
      <Explain tone={c === 0 ? 'good' : biasedOut ? 'bad' : 'neutral'} title={c === 0 ? 'Bias removed' : biasedOut ? 'Bias remains' : 'Dependence present'}>
        {c === 0
          ? `Raw bits are ${pct(raw)} ones, the output ${pct(o)}. For independent bits the pairs 01 and 10 have the same probability, p(1 - p), so the output is unbiased whatever p is. The price: only ${(out.length / n).toFixed(3)} output bits per input bit.`
          : `The bits are dependent, so 01 and 10 are no longer equally likely: the output is ${pct(o)} ones. The extractor's proof assumes independent bits, so it cannot remove this kind of defect.`}
      </Explain>
    </Widget>
  )
}
