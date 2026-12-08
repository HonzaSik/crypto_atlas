/** Toy model of an on-card PIN try counter (OwnerPIN-style). Pure, no JSX. */
export type Policy = 'before' | 'after'
export type Row = { guess: string; correct: boolean; sw: string; note: string; triesAfter: number; cut: boolean }

/**
 * Replay a list of guesses. 'before' = counter decremented in persistent memory before the
 * comparison (restored only after a correct PIN). 'after' = decremented after a failed comparison.
 * An attacker who sees the failure (e.g. via power analysis) and cuts power on a wrong guess:
 * with 'after' the decrement never happens; with 'before' it already did.
 */
export function replay(secret: string, max: number, policy: Policy, cutOnWrong: boolean, guesses: string[]): Row[] {
  let tries = max
  const rows: Row[] = []
  for (const guess of guesses) {
    if (tries === 0) { rows.push({ guess, correct: false, sw: '6983', note: 'PIN blocked, comparison not even performed', triesAfter: 0, cut: false }); continue }
    const correct = guess === secret
    if (correct) { tries = max; rows.push({ guess, correct, sw: '9000', note: 'counter restored to maximum', triesAfter: tries, cut: false }); continue }
    if (cutOnWrong) {
      if (policy === 'before') tries -= 1
      rows.push({ guess, correct, sw: 'none', note: policy === 'before' ? 'power cut, but the decrement was already stored' : 'power cut before the decrement: nothing was counted', triesAfter: tries, cut: true })
      continue
    }
    tries -= 1
    rows.push({ guess, correct, sw: '63C' + tries.toString(16).toUpperCase(), note: `wrong, ${tries} tries remaining`, triesAfter: tries, cut: false })
  }
  return rows
}

/** Probability that a blind attacker hits the PIN within `tries` distinct guesses. */
export const hitChance = (digits: number, tries: number) => Math.min(1, tries / 10 ** digits)
