import assert from 'node:assert/strict'
import { comparisons, recover } from '../src/components/widgets/timingLogic.ts'
const s = [5, 9, 0, 2]
assert.equal(comparisons(s, [0, 1, 2, 3]), 1)
assert.equal(comparisons(s, [5, 3, 0, 2]), 2)
assert.equal(comparisons(s, [5, 9, 0, 0]), 4)
const r = recover(s); assert.deepEqual(r.found, s); assert.equal(r.guesses, 40); assert.ok(r.success)
assert.ok(!recover(s, 10, true).success)
for (let i = 0; i < 10000; i += 37) { const p = [...String(i).padStart(4, '0')].map(Number); assert.deepEqual(recover(p).found, p) }
console.log('timing ok')
