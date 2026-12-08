import { useMemo, useState } from 'react'
import { Explain, Field, Legend, Lede, Stepper, TryThis, Widget, inputCls, stepKeys } from '../ui/Widget.tsx'
import { encBlock, feistelTrace, hex, keysOf, ROUNDS } from './toyCipherLogic.ts'

const h4 = (x: number) => hex(x, 4)
const parse = (s: string, d: number) => (s ? parseInt(s, 16) >>> 0 : d)
const RH = 96, W = 440

function Arrow() {
  return <marker id="fs-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" className="fill-muted" /></marker>
}

export function FeistelStepper() {
  const [inp, setInp] = useState('12345678')
  const [keyHex, setKeyHex] = useState('0badc0de')
  const [dec, setDec] = useState(false)
  const [step, setStep] = useState(1)
  const key = parse(keyHex, 1)
  const keys = dec ? keysOf(key).reverse() : keysOf(key)
  const { steps, out } = useMemo(() => feistelTrace(parse(inp, 0), keys), [inp, keyHex, dec]) // eslint-disable-line react-hooks/exhaustive-deps
  const cur = steps[step], prev = step > 0 ? steps[step - 1] : null
  const recovered = dec && step === ROUNDS && encBlock(out, key) === parse(inp, 0)
  const plain = '12345678'
  const encOut = hex(encBlock(parse(plain, 0), key))
  const keyTag = dec ? (i: number) => `k${ROUNDS + 1 - i}` : (i: number) => `k${i}`
  return (
    <Widget title="Feistel network, round by round">
      <Lede>A Feistel round keeps one half and mixes the other with F. Press Next to run one round at a time. Decryption is the same network with the round keys in reverse order; F is never inverted. Toy cipher: 32-bit block, 16-bit halves, made-up F, not secure.</Lede>
      <TryThis items={[
        { label: 'Encrypt step by step', onClick: () => { setInp(plain); setDec(false); setStep(1) }, active: !dec && inp === plain && step === 1 },
        { label: 'Decrypt the result back', onClick: () => { setInp(encOut); setDec(true); setStep(ROUNDS) }, active: dec && inp === encOut },
        { label: 'Flip one input bit', onClick: () => { setInp('12345679'); setDec(false); setStep(ROUNDS) }, active: inp === '12345679' && !dec },
      ]} />
      <div onKeyDown={stepKeys(step, ROUNDS, setStep)} tabIndex={0} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent/50" aria-label="Feistel stepper, use left and right arrow keys">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Input block (8 hex digits)"><input className={inputCls} maxLength={8} value={inp} onChange={(e) => setInp(e.target.value.replace(/[^0-9a-f]/gi, ''))} /></Field>
          <Field label="Key (8 hex digits)"><input className={inputCls} maxLength={8} value={keyHex} onChange={(e) => setKeyHex(e.target.value.replace(/[^0-9a-f]/gi, ''))} /></Field>
          <label className="col-span-2 flex items-end gap-2 pb-1.5 text-sm sm:col-span-1"><input type="checkbox" checked={dec} onChange={(e) => setDec(e.target.checked)} />Decrypt (round keys reversed)</label>
        </div>
        <Stepper step={step} total={ROUNDS} onStep={setStep} label="Round" />
        <svg viewBox={`0 0 ${W} ${ROUNDS * RH + 78}`} className="mt-4 w-full max-w-2xl" role="img" aria-label="Feistel network rounds with left and right half values">
          <defs><Arrow /></defs>
          {steps.slice(0, step + 1).map((s, i) => {
            const y = 8 + i * RH, last = i === step
            const box = `fill-sunken ${last ? 'stroke-accent' : 'stroke-line'}`
            return (
              <g key={i}>
                <text x="4" y={y + 16} className="fill-muted" fontSize="11">{i === 0 ? 'input' : `after r${i}`}</text>
                <rect x="60" y={y} width="150" height="26" rx="4" className={box} />
                <rect x="250" y={y} width="150" height="26" rx="4" className={box} />
                <text x="135" y={y + 17} textAnchor="middle" className="fill-fg font-mono" fontSize="12">L{i} = {h4(s.L)}</text>
                <text x="325" y={y + 17} textAnchor="middle" className="fill-fg font-mono" fontSize="12">R{i} = {h4(s.R)}</text>
                {i < step && (
                  <g fill="none" strokeWidth="1.5">
                    <line x1="135" y1={y + 26} x2="135" y2={y + 40} className="stroke-muted" markerEnd="url(#fs-arrow)" />
                    <circle cx="135" cy={y + 50} r="9" className="fill-bg stroke-gold" />
                    <text x="135" y={y + 54} textAnchor="middle" className="fill-gold" fontSize="13" stroke="none">⊕</text>
                    <line x1="325" y1={y + 26} x2="325" y2={y + 32} className="stroke-muted" />
                    <rect x="268" y={y + 32} width="114" height="22" rx="4" className="fill-bg stroke-gold" />
                    <text x="325" y={y + 47} textAnchor="middle" className="fill-gold font-mono" fontSize="11" stroke="none">F, {keyTag(i + 1)}={h4(keys[i])}</text>
                    <line x1="268" y1={y + 43} x2="146" y2={y + 50} className="stroke-gold" markerEnd="url(#fs-arrow)" />
                    <polyline points={`392,${y + 26} 392,${y + 66} 135,${y + RH - 6}`} className="stroke-accent" markerEnd="url(#fs-arrow)" />
                    <polyline points={`135,${y + 59} 135,${y + 66} 325,${y + RH - 6}`} className="stroke-gold" markerEnd="url(#fs-arrow)" />
                    <text x="44" y={y + 52} className="fill-muted" fontSize="10" stroke="none" textAnchor="middle">{h4(steps[i + 1].f)}</text>
                  </g>
                )}
              </g>
            )
          })}
          {step === ROUNDS && <text x="60" y={8 + (ROUNDS + 1) * RH - 40} className="fill-fg font-mono" fontSize="12">output = R{ROUNDS} L{ROUNDS} (halves swapped) = {hex(out)}</text>}
        </svg>
        <Legend items={[
          { label: 'Accent line: R is carried down unchanged and becomes the next L', swatch: 'bg-accent' },
          { label: 'Gold: F output, XORed into L to give the next R', swatch: 'bg-gold' },
        ]} />
      </div>
      <Explain tone={recovered ? 'good' : 'neutral'} title={step === 0 ? 'Input split into two halves' : recovered ? 'Decryption recovered the original block' : `Round ${step}${dec ? ' (decrypting)' : ''}`}>
        {step === 0 || !prev ? (
          <>The 32-bit input {hex(parse(inp, 0))} is cut into L0 = {h4(cur.L)} and R0 = {h4(cur.R)}. Press Next to run round 1.</>
        ) : (
          <>L{step} = R{step - 1} = {h4(cur.L)}: the old right half moves left untouched. F(R{step - 1}, {keyTag(step)}) = {h4(cur.f)}, and R{step} = L{step - 1} ⊕ F = {h4(prev.L)} ⊕ {h4(cur.f)} = {h4(cur.R)}.
            {step === ROUNDS && <> After the last round the halves are swapped, giving output {hex(out)}.{' '}
              {recovered ? <>That is the original block: running the same rounds with reversed keys undid encryption, and F was only ever computed forwards.</>
                : dec ? <>Enter the encryption of a block as input to see decryption return it.</>
                : <>Tick Decrypt, or use the second preset, to feed this output back through with reversed keys.</>}</>}
          </>
        )}
      </Explain>
    </Widget>
  )
}
