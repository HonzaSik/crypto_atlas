import { useEffect, useMemo, useState } from 'react'
import { Button } from '../ui/Button.tsx'
import { Explain, Field, inputCls, Legend, Lede, Stat, TryThis, Widget } from '../ui/Widget.tsx'

/** Fibonacci LFSR: register r[0..L-1], tap position p (1-based) = r[p-1]; output = r[L-1]; new bit = XOR of taps shifted into r[0]. */
export function lfsrStep(r: number[], taps: number[]): number[] {
  const fb = taps.reduce((a, t) => a ^ (r[t - 1] ?? 0), 0)
  return [fb, ...r.slice(0, -1)]
}
export function lfsrPeriod(seed: number[], taps: number[]): number {
  const L = seed.length
  let r = seed
  for (let i = 1; i <= 2 ** L; i++) {
    r = lfsrStep(r, taps)
    if (r.every((b, j) => b === seed[j])) return i
  }
  return 0
}

export function LfsrSimulator({ taps: tapsProp = [4, 3], seed: seedProp = '1001' }: { taps?: number[]; seed?: string }) {
  const [seed, setSeed] = useState(seedProp)
  const [taps, setTaps] = useState<number[]>(tapsProp)
  const init = useMemo(() => [...seed].map((c) => (c === '1' ? 1 : 0)), [seed])
  const L = init.length
  const tapsKey = taps.join(',')
  const [reg, setReg] = useState<number[]>(init)
  const [out, setOut] = useState<number[]>([])
  const [steps, setSteps] = useState(0)
  const [running, setRunning] = useState(false)
  const zero = init.every((b) => b === 0)
  const period = useMemo(() => (L <= 20 && !zero && taps.length ? lfsrPeriod(init, taps) : null), [init, taps, L, zero])

  const step = () => { setOut((o) => [...o, reg[L - 1]].slice(-96)); setReg((r) => lfsrStep(r, taps)); setSteps((s) => s + 1) }
  const reset = () => { setReg(init); setOut([]); setSteps(0); setRunning(false) }
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => { setOut((o) => [...o, reg[L - 1]].slice(-96)); setReg((r) => lfsrStep(r, taps)); setSteps((s) => s + 1) }, 350)
    return () => clearInterval(t)
  }, [running, reg, taps, L])
  useEffect(reset, [init, tapsKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const load = (t: number[], sd: string) => { setTaps(t); setSeed(sd) }
  const toggleTap = (pos: number) => setTaps((t) => (t.includes(pos) ? t.filter((x) => x !== pos) : [...t, pos].sort((a, b) => b - a)))
  const onSeed = (v: string) => { const c = v.replace(/[^01]/g, '').slice(0, 10); if (c.length >= 2) setSeed(c) }
  const same = (t: number[], sd: string) => sd === seed && t.join() === tapsKey

  const fullPoly = [...taps.map((t) => (t === 1 ? 'x' : `x^${t}`)), '1'].join(' + ')
  const fb = taps.reduce((a, t) => a ^ (reg[t - 1] ?? 0), 0)
  const max = 2 ** L - 1
  const maximal = period === max
  const tapVals = taps.map((t) => reg[t - 1] ?? 0)

  const cw = Math.min(56, 500 / L), x0 = 80, cy = 70, ch = 44
  const cx = (i: number) => x0 + i * cw + cw / 2
  const xr = x0 + L * cw
  const tone = zero || period === null ? 'neutral' : maximal ? 'good' : 'bad'

  return (
    <Widget title={`LFSR, length ${L}, taps [${taps.join(', ')}]`}>
      <Lede>A linear feedback shift register: each step XORs the tapped (gold) cells, shifts everything one place right and puts the XOR in at the left. The rightmost cell is the output bit. Step it and watch the output stream repeat.</Lede>
      <TryThis items={[
        { label: 'Primitive taps 4, 3', onClick: () => load([4, 3], '1001'), active: same([4, 3], '1001') },
        { label: 'Reducible taps 4, 2: seed 1000', onClick: () => load([4, 2], '1000'), active: same([4, 2], '1000') },
        { label: 'Reducible taps 4, 2: seed 0110', onClick: () => load([4, 2], '0110'), active: same([4, 2], '0110') },
        { label: 'All-zero seed', onClick: () => load([4, 3], '0000'), active: same([4, 3], '0000') },
      ]} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Seed (initial register, 2 to 10 bits of 0/1)"><input className={inputCls} value={seed} maxLength={10} inputMode="numeric" onChange={(e) => onSeed(e.target.value)} /></Field>
        <div className="flex flex-col gap-1 text-xs font-medium text-muted">Taps (cells that feed the XOR)
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {init.map((_, i) => <label key={i} className="inline-flex items-center gap-1 font-normal"><input type="checkbox" checked={taps.includes(i + 1)} onChange={() => toggleTap(i + 1)} />{i + 1}</label>)}
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">Feedback polynomial: <span className="font-mono">{fullPoly}</span></p>
      <svg viewBox="0 0 640 130" className="mt-3 w-full" role="img" aria-label={`Register ${reg.join('')}, feedback bit ${fb}, output bit ${reg[L - 1]}`}>
        {taps.filter((t) => t <= L).map((t) => <path key={t} d={`M${cx(t - 1)} ${cy} V28 H40`} fill="none" className="stroke-gold" strokeWidth="1.5" />)}
        <path d={`M40 28 V${cy + ch / 2 - 10}`} fill="none" className="stroke-gold" strokeWidth="1.5" />
        <circle cx="40" cy={cy + ch / 2} r="11" className="fill-bg stroke-gold" strokeWidth="1.5" />
        <text x="40" y={cy + ch / 2 + 5} textAnchor="middle" className="fill-fg text-[14px]">⊕</text>
        <text x="40" y="118" textAnchor="middle" className="fill-muted font-mono text-[11px]">new bit {fb}</text>
        <path d={`M51 ${cy + ch / 2} H${x0 - 2}`} className="stroke-muted" strokeWidth="1.5" fill="none" markerEnd="url(#lf-arr)" />
        <defs><marker id="lf-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 z" className="fill-muted" /></marker></defs>
        {reg.map((b, i) => {
          const tap = taps.includes(i + 1)
          return (
            <g key={i}>
              <rect x={x0 + i * cw + 2} y={cy} width={cw - 4} height={ch} rx="6" className={`${tap ? 'fill-gold/15 stroke-gold' : 'fill-sunken stroke-line'}`} strokeWidth="1.5" />
              <text x={cx(i)} y={cy + ch / 2 + 6} textAnchor="middle" className="fill-fg font-mono text-[18px] font-semibold">{b}</text>
              <text x={cx(i)} y={cy + ch + 16} textAnchor="middle" className="fill-muted text-[11px]">{i + 1}</text>
            </g>
          )
        })}
        <path d={`M${xr} ${cy + ch / 2} H${xr + 36}`} className="stroke-accent" strokeWidth="2" fill="none" />
        <text x={xr + 42} y={cy + ch / 2 + 5} className="fill-accent font-mono text-[14px] font-semibold">out {reg[L - 1]}</text>
      </svg>
      <Legend items={[{ label: 'Tap cell (feeds the XOR)', swatch: 'bg-gold/15 border border-gold' }, { label: 'Other cell', swatch: 'bg-sunken border border-line' }, { label: 'Output (rightmost cell)', swatch: 'bg-accent' }]} />
      <div className="my-3 flex flex-wrap gap-2">
        <Button onClick={step}>Step</Button>
        <Button variant="primary" onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Run'}</Button>
        <Button variant="ghost" onClick={reset}>Reset</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={`Output stream (last ${Math.min(out.length, 96)} of ${steps} steps)`} value={out.length ? out.join('') : '–'} />
        <Stat label="Period (steps until the seed returns)" value={zero ? 'none: all-zero state never changes' : !taps.length ? 'no taps' : period || 'never returns'} />
        <Stat label={`Maximum period 2^${L} − 1`} value={max} sub={maximal ? 'reached: maximal length (primitive polynomial)' : period ? 'not reached: not primitive' : ''} />
      </div>
      <Explain tone={tone} title={zero ? 'All-zero state is stuck' : maximal ? 'Maximal period' : period ? 'Short period' : 'No period found'}>
        {zero
          ? 'XOR of zeros is zero, so every new bit is 0 and the register never leaves 0000. Any LFSR seed must be nonzero.'
          : !taps.length
            ? 'With no taps the new bit is always 0 and the register empties.'
            : <>Next new bit = XOR of cells {taps.join(' and ')} = {tapVals.join(' ⊕ ')} = {fb}; it enters cell 1 and the rightmost bit {reg[L - 1]} is output. {maximal
              ? `The state visits all ${max} nonzero values before repeating, the longest possible, because the polynomial is primitive.`
              : period
                ? `The state repeats after only ${period} of ${max} possible steps, so the output is more predictable than a primitive polynomial would give. Try another seed: the period depends on it.`
                : 'The seed never comes back, because the rightmost cell is not a tap and information is lost.'}</>}
      </Explain>
    </Widget>
  )
}
