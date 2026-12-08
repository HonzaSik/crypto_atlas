import { useMemo, useState } from 'react'
import { Explain, Field, Lede, Legend, Stat, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { N, buildTable, covered, lookup, makeF, mergedCount } from './hellmanLogic.ts'

const hex = (x: number) => x.toString(16).padStart(2, '0')
const Hx = ({ v }: { v: number }) => <span className="font-mono tabular-nums">{hex(v)}</span>

const PRESETS = [
  { label: 'False alarm', m: 24, t: 8, seed: 3, target: 4 },
  { label: 'Chain merge', m: 40, t: 10, seed: 2, target: 10 },
  { label: 'Key not in the table', m: 12, t: 8, seed: 1, target: 1 },
  { label: 'Different pre-image', m: 12, t: 8, seed: 1, target: 0 },
]

export function HellmanChainLab() {
  const [m, setM] = useState(24)
  const [t, setT] = useState(8)
  const [seed, setSeed] = useState(3)
  const [target, setTarget] = useState<number | null>(4)
  const f = useMemo(() => makeF(seed), [seed])
  const chains = useMemo(() => buildTable(f, m, t, seed), [f, m, t, seed])
  const cov = useMemo(() => covered(chains), [chains])
  const merged = mergedCount(chains)
  const res = target === null ? null : lookup(f, chains, t, target)
  const sps = new Set(chains.map((c) => c.sp))
  const eps = new Set(chains.map((c) => c.ep))
  const C = target === null ? 0 : f[target]
  // Replay the online phase to say which end-point matches were real and which were false alarms.
  const events = useMemo(() => {
    if (target === null || !res) return []
    const out: { step: number; y: number; chain: number; ok: boolean }[] = []
    res.steps.forEach((y, s) => chains.forEach((c, ci) => {
      if (c.ep !== y) return
      if (res.found && out.some((o) => o.ok)) return
      out.push({ step: s, y, chain: ci, ok: c.path.slice(0, t).some((x) => f[x] === C) })
    }))
    return out
  }, [target, res, chains, t, f, C])
  const okChain = events.find((e) => e.ok)?.chain
  const alarmChains = new Set(events.filter((e) => !e.ok).map((e) => e.chain))
  const okPath = okChain === undefined ? [] : chains[okChain].path
  const alarmPath = new Set([...alarmChains].flatMap((ci) => chains[ci].path))
  const sameKey = res?.found && res.key === target
  const S = 22
  const set = (p: (typeof PRESETS)[number]) => { setM(p.m); setT(p.t); setSeed(p.seed); setTarget(p.target) }
  const active = (p: (typeof PRESETS)[number]) => p.m === m && p.t === t && p.seed === seed && p.target === target
  const alarms = res?.falseAlarms ?? 0

  return (
    <Widget title="Hellman table on a toy 8-bit key space">
      <Lede>Toy: 256 keys, and f is a fixed random function standing in for f(k) = E_k(P0). Each cell below is one key. The table stores only the first and last key of each chain. Pick a target key (click a cell) and watch the online phase find it, or fail.</Lede>
      <TryThis items={PRESETS.map((p) => ({ label: p.label, onClick: () => set(p), active: active(p) }))} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label={`Chains m = ${m}`}><input type="range" min={1} max={64} value={m} onChange={(e) => setM(+e.target.value)} /></Field>
        <Field label={`Chain length t = ${t}`}><input type="range" min={1} max={32} value={t} onChange={(e) => setT(+e.target.value)} /></Field>
        <Field label={`Random function f, sample #${seed}`}><input type="range" min={1} max={20} value={seed} onChange={(e) => setSeed(+e.target.value)} /></Field>
        <Field label="Target key (0 to 255; hex shown)">
          <div className="flex items-center gap-2">
            <input type="number" className={`${inputCls} w-20`} min={0} max={N - 1} value={target ?? ''} placeholder="-" onChange={(e) => setTarget(e.target.value === '' ? null : Math.max(0, Math.min(N - 1, Math.floor(+e.target.value) || 0)))} />
            <span className="font-mono text-sm text-fg">{target === null ? '' : `= ${hex(target)}`}</span>
          </div>
        </Field>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Stored" value={`${m} pairs`} sub={`start and end of each chain; ${m * t} steps summarised`} />
        <Stat label="Keys covered" value={`${cov.size} / ${N}`} sub={`${((cov.size / N) * 100).toFixed(0)}% of the key space`} />
        <Stat label="Wasted by merges" value={`${m * t - cov.size}`} sub={`${merged} chain${merged === 1 ? '' : 's'} share an end-point with an earlier one`} />
        <Stat label="Online cost" value={res ? `${t} + ${t}·${res.found ? alarms + 1 : alarms}` : `${t} + ${t}·(a+1)`} sub={res ? 'walk + one rebuild per end-point match' : 'walk + one rebuild per end-point match (a = false alarms)'} />
      </div>
      <svg viewBox={`0 0 ${16 * S + 24} ${16 * S + 24}`} className="mx-auto mt-4 w-full max-w-xl" role="img" aria-label="16 by 16 grid of all 256 keys, coloured by coverage of the Hellman table. Click a cell to choose the target key.">
        {Array.from({ length: N }, (_, k) => {
          const x = 20 + (k % 16) * S, y = 20 + Math.floor(k / 16) * S
          const mark = eps.has(k) ? 'stroke-gold' : sps.has(k) ? 'stroke-accent' : 'stroke-line'
          return (
            <g key={k} onClick={() => setTarget(k)} className="cursor-pointer">
              <rect x={x} y={y} width={S - 2} height={S - 2} rx="3" className={`${cov.has(k) ? 'fill-accent-soft' : 'fill-sunken'} ${mark}`} strokeWidth={eps.has(k) || sps.has(k) ? 2 : 0.5} />
              {alarmPath.has(k) && !okPath.includes(k) && <circle cx={x + S / 2 - 1} cy={y + S - 5} r="1.8" className="fill-none stroke-muted" />}
              {okPath.includes(k) && <circle cx={x + S / 2 - 1} cy={y + S - 5} r="1.8" className="fill-accent" />}
              {res?.found && k === res.key && <rect x={x + 2.5} y={y + 2.5} width={S - 7} height={S - 7} rx="2" className="fill-none stroke-good" strokeWidth="1.5" />}
              {k === target && <rect x={x - 1} y={y - 1} width={S} height={S} rx="3" className="fill-none stroke-fg" strokeWidth="2" />}
              <text x={x + S / 2 - 1} y={y + S / 2 - 1} textAnchor="middle" fontSize="7.5" fontFamily="monospace" className="fill-muted">{hex(k)}</text>
            </g>
          )
        })}
        {Array.from({ length: 16 }, (_, i) => (
          <g key={i}>
            <text x={20 + i * S + S / 2 - 1} y="14" textAnchor="middle" fontSize="8" className="fill-muted" fontFamily="monospace">{i.toString(16)}</text>
            <text x="10" y={20 + i * S + S / 2 + 2} textAnchor="middle" fontSize="8" className="fill-muted" fontFamily="monospace">{i.toString(16)}</text>
          </g>
        ))}
      </svg>
      <p className="mt-1 text-center text-xs text-muted">Key = row digit then column digit, in hex.</p>
      <Legend items={[
        { label: 'covered by a chain', swatch: 'bg-accent-soft border border-line' },
        { label: 'not covered', swatch: 'bg-sunken border border-line' },
        { label: 'start-point (stored)', swatch: 'border-2 border-accent' },
        { label: 'end-point (stored)', swatch: 'border-2 border-gold' },
        { label: 'target key', swatch: 'border-2 border-fg' },
        { label: 'key found', swatch: 'border-2 border-good' },
        { label: 'dot: rebuilt chain (filled = hit, hollow = false alarm)', swatch: 'bg-accent' },
      ]} />
      {res === null || target === null ? (
        <Explain title="Online phase">Choose a target key. The attacker observes only C = f(key), then checks whether C, f(C), f(f(C)), ... is an end-point in the table.</Explain>
      ) : (
        <Explain tone={res.found ? (sameKey ? 'good' : 'neutral') : 'bad'} title={res.found ? (sameKey ? `Key ${hex(res.key!)} recovered` : `Found key ${hex(res.key!)} with f(${hex(res.key!)}) = C, but it is not the target`) : 'Not found: the key is in no stored chain'}>
          <p>The attacker sees C = f({hex(target)}) = <Hx v={C} />. Walk: <span className="font-mono tabular-nums">{res.steps.map(hex).join(' → ')}</span> (each arrow is one evaluation of f).</p>
          {events.length === 0 ? <p className="mt-1">No value on the walk equals a stored end-point, so no chain is rebuilt. Key {hex(target)} lies outside the covered cells (or its chain was cut off by a merge).</p> : (
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {events.map((e, i) => (
                <li key={i}>After {e.step} step{e.step === 1 ? '' : 's'}: <Hx v={e.y} /> is the end-point of chain {e.chain + 1}, so rebuild it from its start-point <Hx v={chains[e.chain].sp} />, costing up to {t} evaluations.{' '}
                  {e.ok ? <>Some key x in that chain has f(x) = C: {sameKey ? 'the target is found.' : 'but it is a different pre-image of C.'}</> : <>No key in it maps to C: <b>false alarm</b>. Two chains merged and share this end-point.</>}</li>
              ))}
            </ul>
          )}
          {res.found && !sameKey && <p className="mt-1">f is not injective, so C can have several pre-images. Test the candidate on a second (P, C) pair.</p>}
          {alarms > 0 && <p className="mt-1">{alarms} false alarm{alarms > 1 ? 's' : ''} cost {alarms} extra chain rebuild{alarms > 1 ? 's' : ''} ({t}·{alarms} evaluations).</p>}
          <p className="mt-1">Cost here: {t} walk + {t}·{res.rebuilds.length} rebuild = {t + t * res.rebuilds.length} evaluations at most, instead of up to {N} for brute force.</p>
        </Explain>
      )}
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-muted">Stored chains (start-point to end-point)</summary>
        <ul className="mt-2 grid gap-1 font-mono tabular-nums sm:grid-cols-2">
          {chains.map((c, i) => <li key={i}><span className="text-muted">{i + 1}.</span> {c.path.map(hex).join(' ')}</li>)}
        </ul>
      </details>
    </Widget>
  )
}
