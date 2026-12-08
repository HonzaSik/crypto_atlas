/** ISO/IEC 7816-4 short-APDU helpers (cases 1-4). Pure, no JSX. */
export type Cmd = { cla: number; ins: number; p1: number; p2: number; data: number[]; le: number | null }
export type Parsed = { ok: true; cmd: Cmd; case: 1 | 2 | 3 | 4; lc: number | null } | { ok: false; error: string }

export const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0')
export const toHex = (b: number[]) => b.map(hex2).join(' ')
export function fromHex(s: string): number[] | null {
  const t = s.replace(/[\s:,]|0x/gi, '')
  if (t.length % 2 || /[^0-9a-f]/i.test(t)) return null
  return (t.match(/../g) ?? []).map((h) => parseInt(h, 16))
}

/** Le is the expected length 1..256; 256 is encoded as 00. null = no Le field. */
export function build(c: Cmd): number[] | string {
  if (c.data.length > 255) return 'Short APDU: at most 255 data bytes'
  if (c.le !== null && (c.le < 1 || c.le > 256)) return 'Short APDU: Le must be 1..256 (256 is sent as 00)'
  const out = [c.cla, c.ins, c.p1, c.p2]
  if (c.data.length) out.push(c.data.length, ...c.data)
  if (c.le !== null) out.push(c.le === 256 ? 0 : c.le)
  return out
}

export function parseCommand(b: number[]): Parsed {
  if (b.length < 4) return { ok: false, error: 'A command APDU has at least 4 bytes (CLA INS P1 P2)' }
  const [cla, ins, p1, p2] = b
  if (b.length === 4) return { ok: true, case: 1, lc: null, cmd: { cla, ins, p1, p2, data: [], le: null } }
  const rest = b.slice(4)
  if (rest.length === 1) return { ok: true, case: 2, lc: null, cmd: { cla, ins, p1, p2, data: [], le: rest[0] === 0 ? 256 : rest[0] } }
  const lc = rest[0]
  const body = rest.slice(1)
  if (lc === 0) return { ok: false, error: 'Lc = 00 would start an extended APDU; this lab handles short APDUs only' }
  if (body.length === lc) return { ok: true, case: 3, lc, cmd: { cla, ins, p1, p2, data: body, le: null } }
  if (body.length === lc + 1) return { ok: true, case: 4, lc, cmd: { cla, ins, p1, p2, data: body.slice(0, lc), le: body[lc] === 0 ? 256 : body[lc] } }
  return { ok: false, error: `Lc = ${lc} but ${body.length} byte(s) follow it (expected ${lc}, or ${lc + 1} with Le)` }
}

export const INS_NAMES: Record<number, string> = { 0xa4: 'SELECT', 0x20: 'VERIFY', 0xb0: 'READ BINARY', 0x84: 'GET CHALLENGE' }
export const insName = (i: number) => INS_NAMES[i] ?? 'not in the chapter list (application-specific or other standard INS)'
export function claName(c: number) {
  if (c === 0x00) return 'ISO class'
  if (c === 0x80) return 'proprietary / GlobalPlatform'
  if (c === 0x84) return 'with secure messaging'
  return 'other class'
}

export type Sw = { sw: string; meaning: string; tone: 'good' | 'bad' | 'neutral'; chapter: boolean }
export function swInfo(sw1: number, sw2: number): Sw {
  const sw = hex2(sw1) + hex2(sw2)
  if (sw === '9000') return { sw, meaning: 'success', tone: 'good', chapter: true }
  if (sw === '6982') return { sw, meaning: 'security status not satisfied', tone: 'bad', chapter: true }
  if (sw === '6A82') return { sw, meaning: 'file or application not found', tone: 'bad', chapter: true }
  if (sw === '6983') return { sw, meaning: 'authentication method blocked', tone: 'bad', chapter: true }
  if (sw1 === 0x63 && (sw2 & 0xf0) === 0xc0) return { sw, meaning: `verification failed, ${sw2 & 15} tries remaining`, tone: 'bad', chapter: true }
  if (sw === '6D00') return { sw, meaning: 'instruction not supported (standard ISO 7816-4 word, not in the chapter text)', tone: 'bad', chapter: false }
  return { sw, meaning: 'status word not covered here', tone: 'neutral', chapter: false }
}

export function parseResponse(b: number[]): { data: number[]; sw: Sw } | string {
  if (b.length < 2) return 'A response APDU ends with SW1 SW2, so it has at least 2 bytes'
  return { data: b.slice(0, -2), sw: swInfo(b[b.length - 2], b[b.length - 1]) }
}
