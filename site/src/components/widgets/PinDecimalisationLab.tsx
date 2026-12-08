import { useMemo, useState } from 'react'
import { Explain, Field, Lede, Legend, Stat, Stepper, TryThis, Widget, inputCls, stepKeys } from '../ui/Widget.tsx'
import { D_ORIG, decimalise, variant1, variant2 } from './pinDecLogic.ts'

const hex = (s: string) => [...s].map((c) => parseInt(c, 16))
const group = (t: string) => t.replace(/(.{4})/g, '$1 ').trim()

export function PinDecimalisationLab() {
  const [mode, setMode] = useState<1 | 2>(1)
  const [nib, setNib] = useState('0268')
  const [off, setOff] = useState('1234')
  const [shown, setShown] = useState(99)

  const okIn = /^[0-9a-fA-F]{4}$/.test(nib) && /^[0-9]{4}$/.test(off)
  const n = okIn ? hex(nib) : [0, 2, 6, 8], o = okIn ? [...off].map(Number) : [1, 2, 3, 4]
  const res = useMemo(() => (mode === 1 ? variant1(n) : variant2(n, o)), [mode, nib, off, okIn]) // eslint-disable-line react-hooks/exhaustive-deps
  const total = res.calls.length, step = Math.min(shown, total)
  const ipin = decimalise(n, D_ORIG).join('')
  const set = (m: 1 | 2, nb: string, of = '1234') => { setMode(m); setNib(nb); setOff(of); setShown(99) }
  const done = step === total
  const sofar = res.calls.slice(0, step)
  const found = res.digits.filter((d) => sofar.some((c) => !c.ok && c.label === `D${d}`))

  return (
    <Widget title="PIN decimalisation-table attack">
      <Lede>The verification command accepts the decimalisation table from the caller and answers only yes or no. Step through the calls an insider makes and watch the 10 000 possible PINs shrink. The PIN generation here is a toy: the truncated ciphertext is typed in directly.</Lede>
      <TryThis items={[
        { label: 'Variant 1: PIN has 4 different digits', onClick: () => set(1, '0268'), active: mode === 1 && nib.toUpperCase() === '0268' },
        { label: 'Variant 1: repeated digits', onClick: () => set(1, '2C2C'), active: mode === 1 && nib.toUpperCase() === '2C2C' },
        { label: 'Variant 2: chapter trace (PIN 1492)', onClick: () => set(2, '0268'), active: mode === 2 && nib.toUpperCase() === '0268' },
        { label: 'Variant 2: repeated digit (not resolved)', onClick: () => set(2, '2C68'), active: mode === 2 && nib.toUpperCase() === '2C68' },
      ]} />
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Field label="Truncated E(PAN): 4 hex digits (toy)">
          <input className={`${inputCls} w-28 tabular-nums`} value={nib} maxLength={4} onChange={(e) => { setNib(e.target.value); setShown(99) }} aria-invalid={!okIn} />
        </Field>
        {mode === 2 && (
          <Field label="Public offset (4 decimal digits)">
            <input className={`${inputCls} w-28 tabular-nums`} value={off} maxLength={4} onChange={(e) => { setOff(e.target.value); setShown(99) }} aria-invalid={!okIn} />
          </Field>
        )}
        <div className="flex gap-1.5" role="group" aria-label="Attack variant">
          {([1, 2] as const).map((m) => (
            <button key={m} onClick={() => set(m, nib, off)} aria-pressed={mode === m}
              className={`rounded-md border px-2.5 py-1.5 text-xs ${mode === m ? 'border-accent bg-accent-soft text-accent' : 'border-line hover:bg-sunken'}`}>
              {m === 1 ? 'Variant 1: known PIN 0000' : 'Variant 2: intercepted EPB'}
            </button>
          ))}
        </div>
      </div>
      {!okIn && <p className="mb-3 text-xs text-bad">Enter 4 hex digits and 4 decimal digits. Showing the default values.</p>}
      <p className="mb-3 text-xs text-muted">Original table D<sub>orig</sub> (hex 0..F maps to): <span className="font-mono tabular-nums text-fg">{group(D_ORIG)}</span>. Secret IPIN: <span className="font-mono tabular-nums text-fg">{ipin}</span>
        {mode === 2 && <>, secret PIN = IPIN + offset mod 10 = <span className="font-mono tabular-nums text-fg">{decimalise(n, D_ORIG).map((d, i) => (d + o[i]) % 10).join('')}</span></>} (the attacker does not see these).</p>

      <div tabIndex={0} onKeyDown={stepKeys(step, total, setShown)} aria-label="Attack calls, use left and right arrow keys to step" className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[22rem] text-left text-xs">
            <thead className="bg-sunken text-muted"><tr><th className="px-2 py-1.5">#</th><th className="px-2 py-1.5">Table sent</th><th className="px-2 py-1.5">Offset</th><th className="px-2 py-1.5">Answer</th></tr></thead>
            <tbody>
              {sofar.length === 0 && <tr><td colSpan={4} className="px-2 py-2 text-muted">No call yet. Press Next.</td></tr>}
              {sofar.map((c, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-2 py-1 tabular-nums">{i + 1}</td>
                  <td className="px-2 py-1 font-mono tabular-nums">{group(c.table)} <span className="text-muted">({c.label})</span></td>
                  <td className="px-2 py-1 font-mono tabular-nums">{c.offset.join('')}</td>
                  <td className={`px-2 py-1 font-semibold ${c.ok ? 'text-good' : 'text-bad'}`}>{c.ok ? 'success' : 'fail'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Stepper step={step} total={total} onStep={setShown} label="Call" />
      </div>
      <Legend items={[{ label: 'success: generated PIN equals the PIN in the EPB', swatch: 'bg-good' }, { label: 'fail: a digit the attacker probed occurs in the IPIN', swatch: 'bg-bad' }]} />

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Stat label="Digits found so far" value={<span className="tabular-nums">{found.length ? found.join(' ') : 'none'}</span>} sub={mode === 1 ? 'occurring digits, order unknown' : 'IPIN digits that occur'} />
        <Stat label="Verification calls" value={<span className="tabular-nums">{step}</span>} sub={done ? 'chapter: 10 for digits' + (mode === 2 ? ', then at most 6 for positions' : '') : 'of this run'} />
        <Stat label="PINs left (brute force: 10 000)" value={<span className="tabular-nums">{done ? (res.pin ? 1 : res.candidates) : '10 000'}</span>} sub={done ? 'computed by this lab' : 'finish the steps'} />
      </div>
      {done && (
        <Explain tone="bad" title={mode === 1 ? 'Digits leak, order does not' : res.ambiguous ? 'Digits found, positions not resolved here' : 'Whole PIN recovered'}>
          {mode === 1 && <>Ten calls reveal which digits occur ({res.digits.join(', ')}). The PIN is some arrangement of them: {res.candidates} candidates instead of 10 000. The chapter gives 36 as the worst case (three different digits) and 24 for four different digits.</>}
          {mode === 2 && !res.ambiguous && <>Each digit that occurs is lowered by 1, and incrementing one offset digit cancels that only at the digit&apos;s own position. Positions took {total - 10} calls (chapter: at most 3 + 2 + 1 = 6). PIN = IPIN digit + offset digit: <span className="font-mono tabular-nums">{res.pin?.join('')}</span>.</>}
          {mode === 2 && res.ambiguous && <>The IPIN has a repeated digit, so a single incremented offset digit never cancels the change. The chapter&apos;s count of at most 6 calls is for four different digits; this lab does not search further.</>}
          {' '}Fix from the chapter: do not accept the table as a free parameter, and limit and monitor failed verifications.
        </Explain>
      )}
      {!done && <Explain>Each call sends a modified table and learns one bit. Press Next to continue ({step}/{total}).</Explain>}
    </Widget>
  )
}
