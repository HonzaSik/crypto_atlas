// Early-exit PIN comparison timing model (chapter: side-channels). Pure logic.
/** Number of `if` comparisons the nested CheckPIN executes. Time is proportional to this. */
export function comparisons(secret: number[], guess: number[], constantTime = false): number {
  const n = secret.length
  if (constantTime) return n
  let lead = 0
  while (lead < n && secret[lead] === guess[lead]) lead++
  return Math.min(lead + 1, n)
}
export const accepted = (secret: number[], guess: number[]) => secret.every((d, i) => d === guess[i])

/** Times for all alphabet symbols at position `pos`, given recovered prefix; remaining digits are 0. */
export function trialTimes(secret: number[], prefix: number[], pos: number, a = 10, constantTime = false) {
  return Array.from({ length: a }, (_, d) => {
    const g = secret.map((_, i) => (i < pos ? prefix[i] : i === pos ? d : 0))
    return { d, t: comparisons(secret, g, constantTime), ok: accepted(secret, g) }
  })
}

/** Digit-by-digit attack. Last digit is identified by the device answering "verified". */
export function recover(secret: number[], a = 10, constantTime = false) {
  const n = secret.length
  const found: number[] = []
  let guesses = 0
  for (let pos = 0; pos < n; pos++) {
    const tr = trialTimes(secret, found, pos, a, constantTime)
    guesses += a
    const best = pos === n - 1 ? tr.find((x) => x.ok) : tr.reduce((m, x) => (x.t > m.t ? x : m), tr[0])
    const unique = tr.filter((x) => x.t === best?.t).length === 1
    if (!best || (pos < n - 1 && !unique)) return { found, guesses, success: false }
    found.push(best.d)
  }
  return { found, guesses, success: true }
}
