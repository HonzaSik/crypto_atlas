import assert from 'node:assert/strict'
import { loweRun } from '../src/components/widgets/loweLogic.ts'
const a = loweRun(false)
assert.equal(a.steps.length, 5); assert.ok(a.bobFooled); assert.deepEqual(a.mallorySecrets, ['K_A', 'K_B'])
const f = loweRun(true)
assert.ok(f.steps.at(-1)!.abort); assert.ok(!f.bobFooled); assert.deepEqual(f.mallorySecrets, ['K_A'])
console.log('lowe ok')
