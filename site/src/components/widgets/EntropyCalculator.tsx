import { useState } from 'react'
import { Explain, Field, inputCls, Legend, Lede, Stat, TryThis, Widget } from '../ui/Widget.tsx'

const presets = [
  { id: 'digits', label: 'Digits (10)', n: 10 },
  { id: 'lower', label: 'Lowercase (26)', n: 26 },
  { id: 'alnum', label: 'Alphanumeric (62)', n: 62 },
  { id: 'print', label: 'Printable ASCII (95)', n: 95 },
  { id: 'custom', label: 'Custom size', n: 0 },
]

export function fmtDuration(sec: number): string {
  if (!isFinite(sec)) return 'forever'
  if (sec < 1) return '< 1 second'
  const u: [string, number][] = [['years', 31557600], ['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]]
  for (const [n, s] of u) if (sec >= s) {
    const v = sec / s
    return v >= 1e6 ? `${v.toExponential(2)} ${n}` : `${v.toLocaleString(undefined, { maximumFractionDigits: 1 })} ${n}`
  }
  return ''
}

export function EntropyCalculator() {
  const [preset, setPreset] = useState('lower')
  const [custom, setCustom] = useState(256)
  const [len, setLen] = useState(8)
  const [rateExp, setRateExp] = useState(9)
  const N = preset === 'custom' ? Math.max(2, custom) : presets.find((p) => p.id === preset)!.n
  const bits = len * Math.log2(N)
  // average case: half the space
  const secs = 2 ** (bits - 1) / 10 ** rateExp
  const set = (p: string, l: number, r: number) => { setPreset(p); setLen(l); setRateExp(r) }
  const is = (p: string, l: number, r: number) => preset === p && len === l && rateExp === r
  const W = 128 // bar scale
  const x = Math.min(bits, W) / W * 600
  const strong = bits >= 100
  const weak = secs < 86400 * 365
  return (
    <Widget title="Entropy and brute-force time">
      <Lede>A secret chosen uniformly at random from N symbols, L long, has L·log₂(N) bits of entropy. Move the sliders and watch how the average brute-force time changes: each extra bit doubles it.</Lede>
      <TryThis items={[
        { label: 'Short lowercase password', onClick: () => set('lower', 8, 9), active: is('lower', 8, 9) },
        { label: 'Longer, bigger alphabet', onClick: () => set('print', 12, 9), active: is('print', 12, 9) },
        { label: 'Same, fast attacker (10^12/s)', onClick: () => set('print', 12, 12), active: is('print', 12, 12) },
        { label: '128-bit key-sized secret', onClick: () => set('print', 20, 15), active: is('print', 20, 15) },
      ]} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Alphabet (charset)">
          <select className={inputCls} value={preset} onChange={(e) => setPreset(e.target.value)}>
            {presets.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </Field>
        {preset === 'custom' && <Field label="Alphabet size N (symbols)"><input type="number" min={2} className={inputCls} value={custom} onChange={(e) => setCustom(Number(e.target.value))} /></Field>}
        <Field label={`Length L = ${len} symbols`}><input type="range" min={1} max={64} value={len} onChange={(e) => setLen(Number(e.target.value))} /></Field>
        <Field label={`Attacker speed = 10^${rateExp} guesses per second`}><input type="range" min={0} max={15} value={rateExp} onChange={(e) => setRateExp(Number(e.target.value))} /></Field>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Entropy H = L·log₂(N)" value={`${bits.toFixed(1)} bits`} sub={`${len} × log₂ ${N} = ${len} × ${Math.log2(N).toFixed(3)}`} />
        <Stat label="Search space N^L (candidates)" value={bits < 64 ? Math.round(2 ** bits).toLocaleString() : `2^${bits.toFixed(1)}`} />
        <Stat label="Average brute-force time" value={fmtDuration(secs)} sub="half the space, uniformly random secret" />
      </div>
      <svg viewBox="0 0 640 56" className="mt-4 w-full" role="img" aria-label={`Entropy ${bits.toFixed(1)} bits on a scale from 0 to ${W} bits`}>
        <rect x="20" y="12" width="600" height="14" rx="4" className="fill-sunken stroke-line" />
        <rect x="20" y="12" width={x} height="14" rx="4" className="fill-accent transition-all" />
        <text x="20" y="46" className="fill-muted font-mono text-[11px]">0 bits</text>
        <text x="620" y="46" textAnchor="end" className="fill-muted font-mono text-[11px]">{W} bits (AES-128 key size)</text>
      </svg>
      <Legend items={[{ label: 'Entropy of this secret (capped at 128 bits)', swatch: 'bg-accent' }, { label: 'Scale: 0 to 128 bits', swatch: 'bg-sunken border border-line' }]} />
      <Explain tone={strong ? 'good' : weak ? 'bad' : 'neutral'} title={strong ? 'Out of reach of brute force' : weak ? 'Falls to brute force' : 'Costly, but not safe by margin'}>
        {len} symbols from an alphabet of {N} give {N}^{len} equally likely secrets, which is {bits.toFixed(1)} bits. At 10^{rateExp} guesses per second the attacker needs on average half of them, about {fmtDuration(secs)}. Every additional bit doubles this time. This holds only for uniformly random choices: human-chosen passwords have far less entropy than the formula suggests.
      </Explain>
    </Widget>
  )
}
