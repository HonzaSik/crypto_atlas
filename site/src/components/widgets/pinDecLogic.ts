/* Toy model of the IBM 3624 Offset method + decimalisation-table attacks (Bond/Zielinski, Clulow).
   TOY: the "truncated encrypted PAN" is typed in as 4 hex nibbles; no cipher is simulated. */

/** Original table used in the chapter's attack description (hex digit 0..F -> decimal digit). */
export const D_ORIG = '0123456789012345'

export const decimalise = (nib: number[], table: string) => nib.map((n) => Number(table[n]))
const add10 = (a: number[], b: number[]) => a.map((x, i) => (x + b[i]) % 10)
const same = (a: number[], b: number[]) => a.every((x, i) => x === b[i])

/** The HSM verification oracle: regenerate IPIN with the caller's table, add the caller's offset, compare with the PIN in the EPB. */
export const verify = (nib: number[], table: string, offset: number[], epbPin: number[]) =>
  same(add10(decimalise(nib, table), offset), epbPin)

export type Call = { label: string; table: string; offset: number[]; ok: boolean; note: string }
export type Result = { calls: Call[]; digits: number[]; candidates: number; pin?: number[]; ipinKnown?: (number | null)[]; ambiguous: boolean; verifyCalls: number }

/** Number of 4-digit strings that use exactly the digits in `ds` (each at least once). */
export const arrangements = (ds: number[]) => {
  let n = 0
  for (let v = 0; v < 10000; v++) {
    const s = String(v).padStart(4, '0')
    if (ds.every((d) => s.includes(String(d))) && [...s].every((c) => ds.includes(Number(c)))) n++
  }
  return n
}

/** Variant 1: offset 0000, attacker holds the EPB of PIN 0000 (made with the all-zero table). Table D_i has 1 where D_orig has digit i. */
export function variant1(nib: number[]): Result {
  const zero = [0, 0, 0, 0], calls: Call[] = [], digits: number[] = []
  for (let i = 0; i < 10; i++) {
    const t = [...D_ORIG].map((c) => (Number(c) === i ? '1' : '0')).join('')
    const ok = verify(nib, t, zero, zero)
    if (!ok) digits.push(i)
    calls.push({ label: `D${i}`, table: t, offset: zero, ok, note: ok ? `success: digit ${i} not in PIN` : `fail: digit ${i} occurs in PIN` })
  }
  return { calls, digits, candidates: arrangements(digits), ambiguous: false, verifyCalls: 10 }
}

/** Variant 2: intercepted EPB of the customer PIN, offset known. D_i writes (i-1) mod 10 where D_orig has i; then single offset digits are incremented. */
export function variant2(nib: number[], offset: number[]): Result {
  const pin = add10(decimalise(nib, D_ORIG), offset)
  const calls: Call[] = [], digits: number[] = []
  for (let i = 0; i < 10; i++) {
    const t = [...D_ORIG].map((c) => (Number(c) === i ? String((i + 9) % 10) : c)).join('')
    const ok = verify(nib, t, offset, pin)
    if (!ok) digits.push(i)
    calls.push({ label: `D${i}`, table: t, offset, ok, note: ok ? `success: digit ${i} not in IPIN` : `fail: digit ${i} occurs in IPIN` })
  }
  const distinct = new Set(digits).size === 4 && digits.length === 4
  const known: (number | null)[] = [null, null, null, null]
  if (!distinct) return { calls, digits, candidates: arrangements(digits), ipinKnown: known, ambiguous: true, verifyCalls: 10 }
  const free = [0, 1, 2, 3]
  for (const i of digits) {
    const t = [...D_ORIG].map((c) => (Number(c) === i ? String((i + 9) % 10) : c)).join('')
    let found = -1
    for (const k of free.slice(0, free.length - 1)) {
      const off = offset.map((x, j) => (j === k ? (x + 1) % 10 : x))
      const ok = verify(nib, t, off, pin)
      calls.push({ label: `D${i}, offset +1 at position ${k + 1}`, table: t, offset: off, ok, note: ok ? `success: digit ${i} is at position ${k + 1}` : 'fail' })
      if (ok) { found = k; break }
    }
    if (found < 0) found = free[free.length - 1] // by elimination
    known[found] = i
    free.splice(free.indexOf(found), 1)
  }
  return { calls, digits, candidates: 1, pin: known.map((d, k) => ((d as number) + offset[k]) % 10), ipinKnown: known, ambiguous: false, verifyCalls: calls.length }
}
