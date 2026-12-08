import { useState } from 'react'
import { Explain, Field, Legend, Lede, Stat, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { recover, trialTimes } from './timingLogic.ts'

const N = 4, A = 10

export function TimingAttackLab() {
  const [pinStr, setPin] = useState('5902')
  const [ct, setCt] = useState(false)
  const [found, setFound] = useState<number[]>([])
  const secret = [...pinStr].map(Number)
  const ok = secret.length === N
  const pos = found.length
  const done = ok && pos >= N
  const tr = ok && !done ? trialTimes(secret, found, pos, A, ct) : []
  const full = recover(ok ? secret : [0, 0, 0, 0], A, ct)
  const reset = (p: string, c: boolean) => { setPin(p); setCt(c); setFound([]) }
  const best = tr.length ? tr.reduce((m, x) => (x.t > m.t ? x : m), tr[0]) : null
  const unique = best ? tr.filter((x) => x.t === best.t).length === 1 : false
  const pick = pos === N - 1 ? tr.find((x) => x.ok) : unique ? best : null
  const tied = tr.length > 0 && !unique
  const keep = () => pick && setFound([...found, pick.d])
  const cell = 'inline-flex h-8 w-8 items-center justify-center rounded-md border font-mono text-base tabular-nums'

  return (
    <Widget title="Timing attack on an early-exit PIN check">
      <Lede>A device compares your guess with its secret 4-digit PIN digit by digit and stops at the first mismatch, so a guess with more correct leading digits takes longer. Pick the slowest digit at each position and the PIN falls out in at most 4 · 10 = 40 guesses. The times are idealised model values (one unit per comparison), not measurements.</Lede>
      <TryThis items={[
        { label: 'Break the PIN', active: !ct, onClick: () => reset(pinStr, false) },
        { label: 'Run the whole attack', onClick: () => { setCt(false); setPin(pinStr); setFound(recover(secret, A, false).found) } },
        { label: 'Constant-time comparison', active: ct, onClick: () => reset(pinStr, true) },
      ]} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Secret PIN (the attacker cannot see it)">
          <input className={inputCls} inputMode="numeric" maxLength={N} value={pinStr} aria-label="Secret PIN" onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, N); if (v.length === N) reset(v, ct); else { setPin(v); setFound([]) } }} />
        </Field>
        <label className="flex items-center gap-2 self-end pb-1.5 text-xs font-medium text-muted">
          <input type="checkbox" checked={ct} onChange={(e) => reset(pinStr, e.target.checked)} /> Constant-time compare
        </label>
        <Stat label="PIN recovered so far" value={Array.from({ length: N }, (_, i) => found[i] ?? '_').join(' ')} sub={`${pos * A} guesses used of at most ${N * A}`} />
      </div>

      {!ok && <p className="mt-3 text-xs text-bad">Enter exactly 4 digits.</p>}
      {ok && !done && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <span className="mr-1">Guess sent to the device, position {pos + 1}:</span>
            {Array.from({ length: N }, (_, i) => (
              <span key={i} className={`${cell} ${i < pos ? 'border-good text-good' : i === pos ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted'}`}>{i < pos ? found[i] : i === pos ? 'd' : 0}</span>
            ))}
            <span>(d = trial digit 0 to 9; known digits fixed, rest 0)</span>
          </div>
          <svg viewBox="0 0 420 190" className="mt-3 w-full max-w-2xl rounded-md border border-line bg-sunken" role="img" aria-label="Comparisons executed for each trial digit at the current PIN position">
            {[1, 2, 3, 4].map((v) => (
              <g key={v}>
                <line x1="38" x2="410" y1={140 - v * 28} y2={140 - v * 28} className="stroke-line" strokeDasharray={v === 0 ? undefined : '2 4'} />
                <text x="32" y={143 - v * 28} textAnchor="end" fontSize="9" className="fill-muted tabular-nums">{v}</text>
              </g>
            ))}
            <text x="10" y="14" fontSize="9" className="fill-muted">comparisons executed (time units)</text>
            {tr.map((x) => {
              const h = x.t * 28
              const hit = pick?.d === x.d
              return (
                <g key={x.d}>
                  <rect x={46 + x.d * 36} y={140 - h} width="26" height={h} rx="2" className={hit ? 'fill-accent' : 'fill-muted'} opacity={hit ? 1 : 0.4} />
                  <text x={59 + x.d * 36} y="156" textAnchor="middle" fontSize="12" className="fill-fg font-mono">{x.d}</text>
                </g>
              )
            })}
            <line x1="38" x2="410" y1="140" y2="140" className="stroke-line" />
            <text x="224" y="180" textAnchor="middle" fontSize="9" className="fill-muted">trial digit d at position {pos + 1}</text>
          </svg>
          <Legend items={[{ label: pos === N - 1 ? 'digit the device accepts' : 'slowest digit (the candidate)', swatch: 'bg-accent' }, { label: 'other digits', swatch: 'bg-muted opacity-40' }]} />
          <div className="mt-3">
            <button type="button" className="rounded-md bg-accent px-3 py-1.5 text-xs text-on-accent transition hover:brightness-110 disabled:opacity-40" disabled={!pick} onClick={keep}>
              {pick ? `Keep digit ${pick.d} and move to position ${pos + 2 > N ? 'done' : pos + 2}` : 'No unique slowest digit'}
            </button>
            <button type="button" className="ml-2 rounded-md border border-line px-3 py-1.5 text-xs transition hover:bg-sunken" onClick={() => setFound([])}>Restart</button>
          </div>
          {pos === N - 1 ? (
            <Explain title="Last digit">All 10 guesses now compare all 4 digits, so timing ties. The device answers "verified" for exactly one digit, and that is the last PIN digit.</Explain>
          ) : tied ? (
            <Explain tone="good" title="Every bar is the same height">Every guess costs {tr[0].t} comparisons, whatever the digit, so the clock tells the attacker nothing and there is no digit to keep.</Explain>
          ) : (
            <Explain tone="bad" title={`Digit ${pick?.d} is slowest`}>The device stops at the first mismatch. A wrong digit at position {pos + 1} ends the check after {pos + 1} comparison{pos ? 's' : ''}; the right digit passes one comparison more, so it takes {(best?.t ?? 0)}. One digit costs 10 guesses, so the whole PIN needs at most {N} · 10 = 40, not 10 000.</Explain>
          )}
        </>
      )}
      {done && (
        <Explain tone="bad" title={`PIN recovered: ${found.join('')}`}>Found with {N} · {A} = {N * A} guesses instead of up to 10 000 for brute force. Each position was attacked on its own, because the delay told which digit was right.</Explain>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Brute force (a^n)" value="10^4" sub="all 10 000 PINs, worst case" />
        <Stat label="Timing attack (n · a)" value="4 · 10 = 40" sub="guesses, worst case" />
        <Stat label="Attack on current setting" value={full.success ? `works, ${full.guesses} guesses` : 'fails'} sub={ct ? 'constant-time compare' : 'early-exit compare'} />
      </div>
    </Widget>
  )
}
