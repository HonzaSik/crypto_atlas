import assert from 'node:assert/strict'
import { add, doubleAndAdd, eq, multiples, points } from '../src/components/widgets/ecPointLogic.ts'

const c11 = { p: 11, a: 1, b: 6 }
assert.equal(points(c11).length + 1, 13) // chapter: 13 points incl. infinity
assert.deepEqual(add(c11, [2, 4], [3, 5]), [7, 2])
assert.deepEqual(add(c11, [2, 4], [2, 4]), [5, 9])
assert.equal(add(c11, [2, 4], [2, 7]), null)

const c23 = { p: 23, a: 1, b: 4 }
assert.equal(points(c23).length + 1, 29)
const P: [number, number] = [0, 2]
const m = multiples(c23, P) // m[k-1] = kP
assert.deepEqual(m[1], [13, 12]); assert.deepEqual(m[2], [11, 9]); assert.deepEqual(m[6], [15, 6])
assert.deepEqual(m[25], [11, 14]); assert.deepEqual(m[27], [0, 21]); assert.equal(m[28], null)
const t = doubleAndAdd(c23, P, 26)
assert.ok(eq(t.at(-1)!.after, [11, 14]))
console.log('ecPoint ok')
