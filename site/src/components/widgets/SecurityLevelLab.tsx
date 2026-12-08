import { useState } from 'react'
import { fmtDuration } from './EntropyCalculator.tsx'
import { Explain, Field, Legend, Lede, Stat, TryThis, Widget } from '../ui/Widget.tsx'

// Lecture table after NIST SP 800-57: [symmetric bits, ECC n bits, RSA/DSA/DH modulus bits]
const NIST: [number, number, number][] = [[56, 112, 512], [80, 160, 1024], [112, 224, 2048], [128, 256, 3072], [192, 384, 7680], [256, 512, 15360]]
const PRESETS: [string, number][] = [['DES', 56], ['2DES (MITM)', 57], ['3DES-2 (MITM)', 112], ['AES-128', 128], ['SHA-256 collision', 128], ['AES-256', 256]]
const YEAR = 31557600
const MARKS: [string, number][] = [['1 hour', 3600], ['1 day', 86400], ['1 year', YEAR], ['80 years', 80 * YEAR], ['age of universe', 1.38e10 * YEAR]]

/** Worst-case seconds for 2^bits trials. Works in log2 to stay finite for 256-bit keys. */
export const log2Seconds = (bits: number, log10Rate: number, log10Machines: number) => bits - (log10Rate + log10Machines) * Math.log2(10)

export function SecurityLevelLab() {
  const [bits, setBits] = useState(56)
  const [rate, setRate] = useState(9)
  const [mach, setMach] = useState(0)
  const [stretch, setStretch] = useState(0)
  const set = (b: number, r: number, m: number, s = 0) => { setBits(b); setRate(r); setMach(m); setStretch(s) }
  const l2 = log2Seconds(bits + stretch, rate, mach)
  const secs = 2 ** l2
  const row = NIST.find((r) => r[0] >= bits) ?? NIST[NIST.length - 1]
  // log2-seconds axis from 2^0 s to the age of the universe and beyond
  const hi = Math.log2(1e12 * 1.38e10 * YEAR)
  const X0 = 10, X1 = 590
  const px = (v: number) => X0 + Math.max(0, Math.min(1, v / hi)) * (X1 - X0)
  const tone = secs < YEAR ? 'bad' : secs >= 1.38e10 * YEAR ? 'good' : 'neutral'
  const is = (b: number, r: number, m: number, s = 0) => bits === b && rate === r && mach === m && stretch === s

  return (
    <Widget title="Attack cost and security level">
      <Lede>Brute force tries up to 2<sup>k</sup> keys. How long that takes depends on the key size k, how fast one machine tests keys, how many machines run in parallel, and how expensive each guess is made. Move one slider and watch the worst-case time and the bar below.</Lede>
      <TryThis items={[
        { label: 'DES on one machine', active: is(56, 9, 0), onClick: () => set(56, 9, 0) },
        { label: 'DES on 1000 machines', active: is(56, 9, 3), onClick: () => set(56, 9, 3) },
        { label: 'AES-128 vs RSA-3072', active: is(128, 9, 0), onClick: () => set(128, 9, 0) },
        { label: 'AES-128 at 10^18 keys/s', active: is(128, 18, 0), onClick: () => set(128, 18, 0) },
      ]} />
      <div className="mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Work factor">
        <span className="smallcaps mr-1 text-muted">Work factor</span>
        {PRESETS.map(([l, b]) => (
          <button key={l} onClick={() => setBits(b)} aria-pressed={bits === b} className={`rounded-md border px-2 py-0.5 text-xs transition ${bits === b ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:text-fg'}`}>{l} <span className="font-mono">2^{b}</span></button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Work: 2^${bits} key trials`}><input type="range" min={32} max={256} value={bits} onChange={(e) => setBits(Number(e.target.value))} className="accent-accent" /></Field>
        <Field label={`Speed: 10^${rate} keys per second per machine`}><input type="range" min={6} max={18} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="accent-accent" /></Field>
        <Field label={`Machines in parallel: 10^${mach} = ${(10 ** mach).toLocaleString()}`}><input type="range" min={0} max={9} value={mach} onChange={(e) => setMach(Number(e.target.value))} className="accent-accent" /></Field>
        <Field label={`Key stretching: 2^${stretch} times more work per guess${stretch === 12 ? ' (about PBKDF2 with 4096 iterations)' : ''}`}><input type="range" min={0} max={24} value={stretch} onChange={(e) => setStretch(Number(e.target.value))} className="accent-accent" /></Field>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Worst case (all keys tried)" value={fmtDuration(secs)} sub={`2^${bits + stretch} / (10^${rate} · 10^${mach}) s`} />
        <Stat label="Average (half the space)" value={fmtDuration(secs / 2)} />
        <Stat label="Same security in public-key" value={<span>ECC {row[1]} · RSA {row[2].toLocaleString()}</span>} sub={`NIST SP 800-57 row for ${row[0]}-bit symmetric`} />
      </div>

      <svg viewBox="0 0 600 76" className="mt-5 w-full" role="img" aria-label={`Worst-case time on a log scale: about ${fmtDuration(secs)}`}>
        <rect x={X0} y="14" width={X1 - X0} height="8" rx="4" className="fill-sunken" />
        <rect x={X0} y="14" width={Math.max(0, px(l2) - X0)} height="8" rx="4" className="fill-accent" />
        {MARKS.map(([l, s], k) => (
          <g key={l}>
            <line x1={px(Math.log2(s))} x2={px(Math.log2(s))} y1="10" y2="28" className="stroke-muted" />
            <text x={px(Math.log2(s))} y={k % 2 ? 56 : 42} textAnchor="middle" fontSize="9" className="fill-muted">{l}</text>
          </g>
        ))}
        <text x={X0} y="72" fontSize="8" className="fill-muted">worst-case time, log scale (each step right is a doubling of time)</text>
      </svg>
      <Legend items={[{ label: 'bar = worst-case time to try every key', swatch: 'bg-accent' }, { label: 'tick = reference durations', swatch: 'bg-muted' }]} />

      <Explain tone={tone} title={tone === 'bad' ? 'Breakable within a year' : tone === 'good' ? 'Beyond the age of the universe' : 'Slow, but not out of reach'}>
        2^{bits + stretch} guesses at 10^{rate + mach} keys per second in total is {fmtDuration(secs)} in the worst case. Every extra key bit doubles that time, ten times more speed or machines removes about 3.3 bits, and stretching by 2^s adds s bits. {bits >= 128 && rate + mach <= 24 ? 'At this size even absurd hardware does not help, which is why 128 bits is the modern floor.' : bits <= 56 ? 'DES-sized keys fall to plain parallel hardware, because brute force parallelises perfectly.' : ''}
      </Explain>

      <table className="mt-4 w-full text-xs tabular-nums">
        <caption className="mb-1 text-left text-muted">Equivalent strengths, NIST SP 800-57 (all values in bits). The row for your key size is highlighted.</caption>
        <thead><tr className="text-left text-muted"><th className="py-1 font-medium">Symmetric key</th><th className="font-medium">ECC n</th><th className="font-medium">RSA / DH modulus</th></tr></thead>
        <tbody>
          {NIST.map((r) => (
            <tr key={r[0]} className={`border-t border-line transition ${r === row ? 'bg-accent-soft text-accent' : ''}`}>
              <td className="py-1 pl-1">{r[0]}</td><td>{r[1]}</td><td>{r[2].toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Widget>
  )
}
