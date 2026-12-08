import assert from 'node:assert/strict'
import { hitChance, replay } from '../src/components/widgets/pinTryLogic.ts'

const g = ['0000', '0001', '0002', '0003', '0004']
const ok = replay('4821', 3, 'before', true, g)
assert.deepEqual(ok.map((r) => r.triesAfter), [2, 1, 0, 0, 0])
assert.equal(ok[3].sw, '6983')
const bad = replay('4821', 3, 'after', true, g)
assert.deepEqual(bad.map((r) => r.triesAfter), [3, 3, 3, 3, 3]) // unlimited guesses
const plain = replay('4821', 3, 'before', false, ['0000', '4821'])
assert.equal(plain[0].sw, '63C2'); assert.equal(plain[1].sw, '9000'); assert.equal(plain[1].triesAfter, 3)
assert.equal(hitChance(4, 3), 0.0003)
console.log('pinTry ok')
