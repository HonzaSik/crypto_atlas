import { useState } from 'react'
import { Explain, Legend, Lede, TryThis, Widget } from '../ui/Widget.tsx'
import { ATTACKS, POOL, judge, ownerOf } from './attackMatchLogic.ts'

export function AttackMatchLab() {
  const [attack, setAttack] = useState('sca')
  const [chosen, setChosen] = useState<string[]>(['Active shield mesh'])
  const a = ATTACKS.find((x) => x.id === attack)!
  const j = judge(attack, chosen)
  const toggle = (c: string) => setChosen(chosen.includes(c) ? chosen.filter((x) => x !== c) : [...chosen, c])
  const go = (id: string, c: string[]) => { setAttack(id); setChosen(c) }
  const tone = !chosen.length ? 'neutral' : j.misfit.length && !j.fit.length ? 'bad' : j.fit.length === j.total && !j.misfit.length ? 'good' : 'neutral'
  return (
    <Widget title="Attack class and matching countermeasure">
      <Lede>Pick an attack class, then tick the countermeasures you would deploy. Each is marked as listed in the chapter for this class or not; a defence aimed at another class does nothing here.</Lede>
      <TryThis items={[
        { label: 'Power analysis vs active shield', onClick: () => go('sca', ['Active shield mesh']), active: attack === 'sca' && chosen.length === 1 && chosen[0] === 'Active shield mesh' },
        { label: 'Power analysis vs masking', onClick: () => go('sca', ['Masking and blinding']), active: attack === 'sca' && chosen.length === 1 && chosen[0] === 'Masking and blinding' },
        { label: 'Voltage glitch vs sensors', onClick: () => go('fault', ['Voltage, frequency, light and temperature sensors']), active: attack === 'fault' && chosen.length === 1 },
        { label: 'Relay attack vs distance bounding', onClick: () => go('proto', ['Distance bounding']), active: attack === 'proto' && chosen.length === 1 && chosen[0] === 'Distance bounding' },
      ]} />
      <div role="radiogroup" aria-label="Attack class" className="grid gap-1.5 sm:grid-cols-2">
        {ATTACKS.map((x) => (
          <button key={x.id} role="radio" aria-checked={attack === x.id} onClick={() => setAttack(x.id)}
            className={`rounded-md border px-3 py-2 text-left text-sm transition ${attack === x.id ? 'border-accent bg-accent-soft text-accent' : 'border-line hover:bg-sunken'}`}>{x.name}</button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Examples: {a.examples}.</p>

      <fieldset className="mt-4">
        <legend className="mb-1.5 text-xs font-medium text-muted">Countermeasures to deploy ({chosen.length} selected)</legend>
        <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
          {POOL.map((c) => {
            const on = chosen.includes(c)
            const fits = a.counters.includes(c)
            return (
              <label key={c} className={`flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-sm ${on ? (fits ? 'border-good bg-good/5' : 'border-bad bg-bad/5') : 'border-line'}`}>
                <input type="checkbox" className="mt-1" checked={on} onChange={() => toggle(c)} />
                <span>{c}{on && <span className={`ml-1.5 text-xs ${fits ? 'text-good' : 'text-bad'}`}>{fits ? 'listed for this class' : `aimed at: ${ownerOf(c).name}`}</span>}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <Legend items={[{ label: 'listed for the chosen attack class', swatch: 'bg-good' }, { label: 'aimed at a different class', swatch: 'bg-bad' }, { label: 'not selected', swatch: 'border border-line bg-bg' }]} />

      <Explain tone={tone} title={`${j.fit.length} of ${j.total} listed countermeasures selected`}>
        {!chosen.length ? <>Nothing selected: against {a.name.toLowerCase()} the card has no listed defence in this setup.</> : <>
          {j.misfit.length > 0 && <p>Not relevant to this class: {j.misfit.join('; ')}.</p>}
          {j.fit.length > 0 && <p>Relevant: {j.fit.join('; ')}.</p>}
          {j.missing.length > 0 && <p className="text-muted">Still missing from the chapter list: {j.missing.join('; ')}.</p>}
        </>}
        <p className="mt-1 text-muted">The table lists typical pairings only. Real cards combine several layers, and certified does not mean secure (ROCA, Minerva).</p>
      </Explain>
    </Widget>
  )
}
