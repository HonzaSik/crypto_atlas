import { useState } from 'react'
import { Explain, Legend, Lede, Stat, TryThis, Widget } from '../ui/Widget.tsx'
import { hitChance, replay, type Policy } from './pinTryLogic.ts'

const SECRET = '4821'
const MAX = 3
const wrong = (n: number) => String(n).padStart(4, '0')

export function PinTryLab() {
  const [policy, setPolicy] = useState<Policy>('before')
  const [cut, setCut] = useState(true)
  const [guesses, setGuesses] = useState<string[]>(['0000', '0001', '0002', '0003', '0004', '0005'])
  const rows = replay(SECRET, MAX, policy, cut, guesses)
  const left = rows.length ? rows[rows.length - 1].triesAfter : MAX
  const counted = rows.filter((r) => !r.correct && r.sw !== '6983').length
  const blocked = left === 0
  const unlimited = counted >= MAX && left > 0
  const preset = (p: Policy, c: boolean, n: number) => { setPolicy(p); setCut(c); setGuesses(Array.from({ length: n }, (_, i) => wrong(i))) }
  const btn = 'rounded-md border border-line px-3 py-1.5 text-sm transition hover:bg-sunken'
  return (
    <Widget title="PIN try counter and the decrement-first rule (toy)">
      <Lede>An attacker who can see a wrong comparison (for example by power analysis) tries to cut power before the card records it. Compare where the counter is decremented and watch whether guesses stay limited.</Lede>
      <TryThis items={[
        { label: 'Decrement before compare, power cut', onClick: () => preset('before', true, 6), active: policy === 'before' && cut },
        { label: 'Decrement after compare, power cut', onClick: () => preset('after', true, 6), active: policy === 'after' && cut },
        { label: 'No attack, honest wrong PINs', onClick: () => preset('before', false, 3), active: !cut },
      ]} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <fieldset className="flex flex-wrap items-center gap-3 text-sm">
          <legend className="mb-1 text-xs font-medium text-muted">Card implementation</legend>
          {(['before', 'after'] as const).map((p) => (
            <label key={p} className="inline-flex items-center gap-1.5"><input type="radio" name="pin-policy" checked={policy === p} onChange={() => setPolicy(p)} />{p === 'before' ? 'decrement before compare' : 'decrement after failed compare'}</label>
          ))}
        </fieldset>
        <label className="inline-flex items-center gap-1.5 text-sm"><input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} />attacker cuts power on each wrong guess</label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} onClick={() => setGuesses([...guesses, wrong(guesses.length)])}>Guess next wrong PIN</button>
        <button className={btn} onClick={() => setGuesses([...guesses, SECRET])}>Enter the correct PIN ({SECRET})</button>
        <button className={btn} onClick={() => setGuesses([])}>Reset card</button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Try counter limit" value={MAX} sub="OwnerPIN maximum tries" />
        <Stat label="Tries remaining" value={left} sub="stored in persistent memory" />
        <Stat label="Wrong guesses made" value={guesses.filter((g) => g !== SECRET).length} sub="distinct values tried" />
        <Stat label="Chance of hit, 4 digits" value={`${(hitChance(4, MAX) * 100).toFixed(2)}%`} sub={`${MAX} / 10^4 within the limit`} />
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs tabular-nums" aria-label="Guess log">
          <thead className="text-muted"><tr><th className="py-1 pr-3 font-medium">#</th><th className="pr-3 font-medium">PIN guess</th><th className="pr-3 font-medium">Card answer (SW)</th><th className="pr-3 font-medium">Tries left</th><th className="font-medium">What happened</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line">
                <td className="py-1 pr-3">{i + 1}</td>
                <td className="pr-3 font-mono">{r.guess}</td>
                <td className={`pr-3 font-mono ${r.sw === '9000' ? 'text-good' : r.sw === 'none' ? 'text-muted' : 'text-bad'}`}>{r.sw}</td>
                <td className="pr-3 font-mono">{r.triesAfter}</td>
                <td className="text-muted">{r.note}</td>
              </tr>
            ))}
            {!rows.length && <tr className="border-t border-line"><td colSpan={5} className="py-2 text-muted">No guesses yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Legend items={[{ label: '9000 correct PIN', swatch: 'bg-good' }, { label: '63Cx wrong, x tries left; 6983 blocked', swatch: 'bg-bad' }, { label: 'none: no answer, power was cut', swatch: 'bg-muted' }]} />

      <Explain tone={unlimited ? 'bad' : blocked ? 'good' : 'neutral'} title={unlimited ? 'Counter bypassed' : blocked ? 'Card blocked the PIN' : 'Counter intact'}>
        {unlimited
          ? <>The card compared first and would decrement afterwards, so cutting power after the failed comparison left the counter at {left}. The attacker has already made {counted} wrong guesses against a limit of {MAX} and can continue through all 10^4 values.</>
          : blocked
            ? <>The decrement was stored before the comparison, so each wrong guess cost a try even when power was cut. After {MAX} wrong guesses the answer is 6983 and only a PUK or the issuer can unblock it.</>
            : <>Tries remaining: {left} of {MAX}. A correct PIN restores the counter to {MAX}. This is a toy model with a fixed secret; real cards also compare in constant time.</>}
      </Explain>
    </Widget>
  )
}
