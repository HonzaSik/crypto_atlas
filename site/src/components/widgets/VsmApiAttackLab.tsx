import { useState } from 'react'
import { Explain, Legend, Lede, Stepper, TryThis, Widget, stepKeys } from '../ui/Widget.tsx'
import { blockedAt, trace, type Scenario } from './vsmLogic.ts'

export function VsmApiAttackLab() {
  const [sc, setSc] = useState<Scenario>('knownKey')
  const [fixed, setFixed] = useState(false)
  const [shown, setShown] = useState(99)
  const msgs = trace(sc), cut = blockedAt(sc, fixed)
  const total = cut >= 0 ? cut + 1 : msgs.length, step = Math.min(shown, total)
  const pick = (s: Scenario, f: boolean) => { setSc(s); setFixed(f); setShown(99) }
  const done = step === total
  return (
    <Widget title="Visa Security Module: two API attacks">
      <Lede>Both attacks use only documented commands. Step through the calls between the attacker and the VSM, then switch on the fix to see which call is refused. Tokens are written symbolically: no cipher is simulated.</Lede>
      <TryThis items={[
        { label: 'Known-key: same key part twice', onClick: () => pick('knownKey', false), active: sc === 'knownKey' && !fixed },
        { label: 'Two-time type: KPD used as terminal key', onClick: () => pick('twoTime', false), active: sc === 'twoTime' && !fixed },
        { label: 'Apply the fix to this attack', onClick: () => pick(sc, true), active: fixed },
      ]} />
      <div tabIndex={0} onKeyDown={stepKeys(step, total, setShown)} aria-label="Message trace, use left and right arrow keys" className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        <div className="mb-1 hidden grid-cols-2 gap-3 text-xs font-medium text-muted sm:grid"><span>Attacker (malicious programmer) sends</span><span>VSM answers</span></div>
        <ol className="space-y-2">
          {msgs.slice(0, step).map((m, i) => {
            const stop = fixed && i === cut
            return (
              <li key={i} className={`grid grid-cols-1 gap-1 rounded-md border px-3 py-2 sm:grid-cols-2 sm:gap-3 ${stop ? 'border-good/60 bg-good/5' : 'border-line bg-sunken'}`}>
                <code className="break-words font-mono text-xs">{i + 1}. {m.call}</code>
                <span className={`text-xs ${stop ? 'text-good' : ''}`}>{stop ? m.blocked : <code className="font-mono">{m.reply}</code>}{!stop && m.learns && <span className="block text-bad">attacker learns: {m.learns}</span>}</span>
              </li>
            )
          })}
          {step === 0 && <li className="text-xs text-muted">Press Next to send the first command.</li>}
        </ol>
        <Stepper step={step} total={total} onStep={setShown} label="Call" />
      </div>
      <Legend items={[{ label: 'normal exchange', swatch: 'bg-sunken border border-line' }, { label: 'refused by the fixed VSM', swatch: 'bg-good' }, { label: 'text in red: what the attacker gains', swatch: 'bg-bad' }]} />
      {done && (fixed
        ? <Explain tone="good" title="Attack stopped">{sc === 'knownKey' ? 'Real dual control: the parts must come from different officers, and a combination that yields a known or weak value is rejected.' : 'A separate type and master key for PIN derivation keys, so KPD can never be passed where a terminal key is expected.'}</Explain>
        : <Explain tone="bad" title={sc === 'knownKey' ? 'Key parts are not separated' : 'Same type, two roles'}>{sc === 'knownKey'
          ? 'The VSM does not check that the two parts differ, so XORing a part with itself gives the key 0. The attacker knows a valid terminal key, exports KPD under it and computes any PIN. Problem class: insufficient key integrity.'
          : 'KPD and the terminal keys have the same type, so they are encrypted under the same master key and the VSM cannot tell them apart. E_KPD(PAN) is a ciphertext that is also the PIN (up to decimalisation): encrypted data can still be sensitive. Problem class: insufficient key integrity (weak type separation).'}</Explain>)}
      {!done && <Explain>Step {step} of {total}.</Explain>}
    </Widget>
  )
}
