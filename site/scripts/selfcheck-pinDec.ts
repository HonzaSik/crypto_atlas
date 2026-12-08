import assert from 'node:assert/strict'
import { arrangements, decimalise, variant1, variant2 } from '../src/components/widgets/pinDecLogic.ts'

// chapter worked example: DT 0123 4567 8901 2789, nibbles 3F7C -> IPIN 3972
assert.deepEqual(decimalise([3, 15, 7, 12], '0123456789012789'), [3, 9, 7, 2])
// chapter counts: 3 distinct digits -> 36, 4 distinct -> 24
assert.equal(arrangements([1, 2, 3]), 36)
assert.equal(arrangements([1, 2, 3, 4]), 24)
assert.equal(arrangements([5]), 1)
// variant 1 finds exactly the digits of the IPIN (0268 via nibbles 0,2,6,8)
const r1 = variant1([0, 2, 6, 8])
assert.deepEqual(r1.digits, [0, 2, 6, 8]); assert.equal(r1.candidates, 24); assert.equal(r1.verifyCalls, 10)
assert.deepEqual(variant1([3, 3, 3, 3]).digits, [3])
// variant 2: chapter trace, customer PIN 1492, offset 1234, IPIN 0268 -> full PIN, <= 6 position calls
const r2 = variant2([0, 2, 6, 8], [1, 2, 3, 4])
assert.deepEqual(r2.pin, [1, 4, 9, 2]); assert.ok(r2.calls.length - 10 <= 6); assert.equal(r2.ambiguous, false)
assert.equal(variant2([1, 1, 2, 3], [0, 0, 0, 0]).ambiguous, true)
console.log('pinDec ok')
