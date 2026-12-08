import { useState } from 'react'
import { Explain, Field, Legend, Lede, TryThis, Widget, inputCls } from '../ui/Widget.tsx'
import { build, claName, fromHex, hex2, insName, parseCommand, parseResponse, toHex } from './apduLogic.ts'

type S = { cla: string; ins: string; p1: string; p2: string; data: string; le: string; resp: string }
const PRESETS: Record<string, S> = {
  select: { cla: '00', ins: 'A4', p1: '04', p2: '00', data: 'A0 00 00 00 03 10 10', le: '', resp: '90 00' },
  wrong: { cla: '00', ins: '20', p1: '00', p2: '01', data: '31 32 33 34', le: '', resp: '63 C2' },
  blocked: { cla: '00', ins: '20', p1: '00', p2: '01', data: '31 32 33 34', le: '', resp: '69 83' },
  nofile: { cla: '00', ins: 'A4', p1: '04', p2: '00', data: 'A0 00 00 00 03 FF FF', le: '', resp: '6A 82' },
  read: { cla: '00', ins: 'B0', p1: '00', p2: '00', data: '', le: '16', resp: '01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F 10 90 00' },
}
const one = (s: string) => { const b = fromHex(s); return b && b.length === 1 ? b[0] : null }

export function ApduLab() {
  const [s, setS] = useState<S>(PRESETS.select)
  const [pick, setPick] = useState('select')
  const set = (k: keyof S) => (e: React.ChangeEvent<HTMLInputElement>) => { setS({ ...s, [k]: e.target.value }); setPick('') }
  const preset = (k: string) => { setS(PRESETS[k]); setPick(k) }

  const f = { cla: one(s.cla), ins: one(s.ins), p1: one(s.p1), p2: one(s.p2) }
  const data = fromHex(s.data)
  const leN = s.le.trim() === '' ? null : /^\d+$/.test(s.le.trim()) ? +s.le : NaN
  let err = ''
  if (f.cla === null || f.ins === null || f.p1 === null || f.p2 === null) err = 'CLA, INS, P1 and P2 are each exactly one byte (two hex digits).'
  else if (!data) err = 'Data must be pairs of hex digits.'
  else if (Number.isNaN(leN)) err = 'Le must be a decimal number 1 to 256, or empty.'
  let bytes: number[] = []
  let parsed: ReturnType<typeof parseCommand> | null = null
  if (!err) {
    const b = build({ cla: f.cla!, ins: f.ins!, p1: f.p1!, p2: f.p2!, data: data!, le: leN as number | null })
    if (typeof b === 'string') err = b
    else { bytes = b; parsed = parseCommand(b) }
  }
  const rb = fromHex(s.resp)
  const resp = rb ? parseResponse(rb) : 'Response must be pairs of hex digits.'

  type Box = { b: number; name: string; cls: string }
  const boxes: Box[] = []
  if (parsed?.ok) {
    const c = parsed.cmd
    boxes.push({ b: c.cla, name: 'CLA', cls: 'border-accent bg-accent-soft' }, { b: c.ins, name: 'INS', cls: 'border-gold bg-sunken' },
      { b: c.p1, name: 'P1', cls: 'border-muted bg-sunken' }, { b: c.p2, name: 'P2', cls: 'border-muted bg-sunken' })
    if (parsed.lc !== null) boxes.push({ b: parsed.lc, name: 'Lc', cls: 'border-good bg-sunken' })
    c.data.forEach((d, i) => boxes.push({ b: d, name: `D${i + 1}`, cls: 'border-line bg-bg' }))
    if (c.le !== null) boxes.push({ b: c.le === 256 ? 0 : c.le, name: 'Le', cls: 'border-accent bg-bg' })
  }
  const kind = parsed?.ok ? ['', 'case 1: header only', 'case 2: header + Le', 'case 3: header + Lc + data', 'case 4: header + Lc + data + Le'][parsed.case] : ''
  const sw = typeof resp === 'string' ? null : resp.sw

  return (
    <Widget title="APDU builder and parser (ISO 7816-4, short APDUs)">
      <Lede>Edit the command fields and watch the bytes assemble: Lc is computed from the data length, Le is optional. Below, paste a response and read its status word SW1 SW2.</Lede>
      <TryThis items={[
        { label: 'SELECT applet by AID', onClick: () => preset('select'), active: pick === 'select' },
        { label: 'VERIFY, wrong PIN (63C2)', onClick: () => preset('wrong'), active: pick === 'wrong' },
        { label: 'VERIFY, PIN blocked (6983)', onClick: () => preset('blocked'), active: pick === 'blocked' },
        { label: 'SELECT unknown AID (6A82)', onClick: () => preset('nofile'), active: pick === 'nofile' },
        { label: 'READ BINARY, Le = 16', onClick: () => preset('read'), active: pick === 'read' },
      ]} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="CLA (hex byte)"><input className={inputCls} value={s.cla} onChange={set('cla')} maxLength={2} /></Field>
        <Field label="INS (hex byte)"><input className={inputCls} value={s.ins} onChange={set('ins')} maxLength={2} /></Field>
        <Field label="P1 (hex byte)"><input className={inputCls} value={s.p1} onChange={set('p1')} maxLength={2} /></Field>
        <Field label="P2 (hex byte)"><input className={inputCls} value={s.p2} onChange={set('p2')} maxLength={2} /></Field>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_9rem]">
        <Field label="Command data (hex bytes, empty = none)"><input className={inputCls} value={s.data} onChange={set('data')} /></Field>
        <Field label="Le (decimal 1-256, empty = none)"><input className={inputCls} value={s.le} onChange={set('le')} inputMode="numeric" /></Field>
      </div>

      <p className="mt-4 mb-1 text-xs font-medium text-muted">Command APDU, sent host to card</p>
      {err ? <p className="rounded-md border border-bad bg-bad/5 px-3 py-2 text-sm text-bad">{err}</p> : (
        <>
          <div className="flex flex-wrap gap-1.5" role="img" aria-label={`Command APDU bytes: ${toHex(bytes)}`}>
            {boxes.map((x, i) => (
              <div key={i} className={`min-w-9 rounded-md border px-1.5 py-1 text-center ${x.cls}`}>
                <div className="font-mono text-sm tabular-nums">{hex2(x.b)}</div>
                <div className="text-[0.65rem] text-muted">{x.name}</div>
              </div>
            ))}
          </div>
          <Legend items={[
            { label: 'CLA class', swatch: 'bg-accent-soft border border-accent' }, { label: 'INS instruction', swatch: 'bg-sunken border border-gold' },
            { label: 'P1, P2 parameters', swatch: 'bg-sunken border border-muted' }, { label: 'Lc length of data', swatch: 'bg-sunken border border-good' },
            { label: 'D1.. data bytes', swatch: 'bg-bg border border-line' }, { label: 'Le expected response length (00 = 256)', swatch: 'bg-bg border border-accent' },
          ]} />
        </>
      )}

      <Field label="Response APDU (hex: optional data, then SW1 SW2)">
        <input className={`${inputCls} mt-4`} value={s.resp} onChange={set('resp')} />
      </Field>
      {typeof resp !== 'string' && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5" role="img" aria-label={`Response data ${toHex(resp.data) || 'none'}, status word ${resp.sw.sw}`}>
          {resp.data.map((d, i) => <div key={i} className="min-w-9 rounded-md border border-line bg-bg px-1.5 py-1 text-center"><div className="font-mono text-sm tabular-nums">{hex2(d)}</div><div className="text-[0.65rem] text-muted">R{i + 1}</div></div>)}
          {[resp.sw.sw.slice(0, 2), resp.sw.sw.slice(2)].map((d, i) => <div key={i} className={`min-w-9 rounded-md border px-1.5 py-1 text-center ${resp.sw.tone === 'good' ? 'border-good bg-good/5' : resp.sw.tone === 'bad' ? 'border-bad bg-bad/5' : 'border-muted bg-sunken'}`}><div className="font-mono text-sm tabular-nums">{d}</div><div className="text-[0.65rem] text-muted">SW{i + 1}</div></div>)}
        </div>
      )}
      <Legend items={[{ label: 'R1.. response data', swatch: 'bg-bg border border-line' }, { label: 'SW success', swatch: 'bg-good/5 border border-good' }, { label: 'SW error or refusal', swatch: 'bg-bad/5 border border-bad' }, { label: 'SW not covered', swatch: 'bg-sunken border border-muted' }]} />

      <Explain tone={err || !sw ? 'neutral' : sw.tone}>
        {!err && parsed?.ok && <p>Command: <span className="font-mono">{toHex(bytes)}</span> ({bytes.length} bytes, {kind}). CLA {hex2(parsed.cmd.cla)} is {claName(parsed.cmd.cla)}; INS {hex2(parsed.cmd.ins)} is {insName(parsed.cmd.ins)}.{parsed.lc !== null && ` Lc = ${parsed.lc} announces ${parsed.lc} data byte(s).`}</p>}
        {sw ? <p>Response status word <span className="font-mono">{sw.sw}</span>: {sw.meaning}.{!sw.chapter && ' Not one of the codes listed in the chapter.'}</p> : typeof resp === 'string' && <p>{resp}</p>}
        <p className="text-muted">Plain APDUs are neither encrypted nor authenticated: anyone on the host or on the line reads and can change every byte shown here, including a PIN in VERIFY.</p>
      </Explain>
    </Widget>
  )
}
