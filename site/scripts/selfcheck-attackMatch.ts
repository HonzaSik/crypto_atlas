import assert from 'node:assert/strict'
import { ATTACKS, POOL, judge, ownerOf } from '../src/components/widgets/attackMatchLogic.ts'

assert.equal(POOL.length, ATTACKS.reduce((s, a) => s + a.counters.length, 0))
assert.equal(new Set(POOL).size, POOL.length)
assert.equal(ownerOf('Active shield mesh').id, 'inv')
const j = judge('sca', ['Masking and blinding', 'Active shield mesh'])
assert.deepEqual(j.fit, ['Masking and blinding']); assert.deepEqual(j.misfit, ['Active shield mesh'])
assert.equal(j.missing.length, 4)
console.log('attackMatch ok')
