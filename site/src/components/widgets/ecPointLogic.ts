// Short Weierstrass curve Y^2 = X^3 + aX + b over Z_p; null = point at infinity.
export type Pt = [number, number] | null
export type Curve = { p: number; a: number; b: number }

export const mod = (x: number, p: number) => ((x % p) + p) % p
export function inv(x: number, p: number): number {
  const r = mod(x, p)
  for (let i = 1; i < p; i++) if ((r * i) % p === 1) return i
  throw new Error('no inverse')
}
export const nonsingular = ({ p, a, b }: Curve) => mod(4 * a ** 3 + 27 * b ** 2, p) !== 0

export function points({ p, a, b }: Curve): [number, number][] {
  const out: [number, number][] = []
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y - (x ** 3 + a * x + b), p) === 0) out.push([x, y])
  return out
}

export type AddInfo = { r: Pt; lambda?: number; kind: 'inf+' | 'inverse' | 'add' | 'double' }
export function addInfo(c: Curve, P: Pt, Q: Pt): AddInfo {
  const { p, a } = c
  if (!P) return { r: Q, kind: 'inf+' }
  if (!Q) return { r: P, kind: 'inf+' }
  const [x1, y1] = P, [x2, y2] = Q
  if (x1 === x2 && mod(y1 + y2, p) === 0) return { r: null, kind: 'inverse' }
  const dbl = x1 === x2 && y1 === y2
  const lambda = dbl ? mod((3 * x1 * x1 + a) * inv(2 * y1, p), p) : mod((y2 - y1) * inv(x2 - x1, p), p)
  const x3 = mod(lambda * lambda - x1 - x2, p)
  const y3 = mod(lambda * (x1 - x3) - y1, p)
  return { r: [x3, y3], lambda, kind: dbl ? 'double' : 'add' }
}
export const add = (c: Curve, P: Pt, Q: Pt) => addInfo(c, P, Q).r
export const eq = (P: Pt, Q: Pt) => (P === null || Q === null ? P === Q : P[0] === Q[0] && P[1] === Q[1])

/** k*P for k = 0..: list of multiples until infinity is reached (inclusive). */
export function multiples(c: Curve, P: Pt, max = 200): Pt[] {
  const out: Pt[] = [P]
  let R = P
  while (R !== null && out.length < max) { R = add(c, R, P); out.push(R) }
  return out
}

/** Double-and-add bit trace, MSB first: [bit, value after step]. */
export function doubleAndAdd(c: Curve, P: Pt, k: number) {
  const bits = k.toString(2).split('').map(Number)
  let R: Pt = null
  return bits.map((bit) => {
    R = add(c, R, R)
    const dbl = R
    if (bit) R = add(c, R, P)
    return { bit, dbl, after: R }
  })
}
