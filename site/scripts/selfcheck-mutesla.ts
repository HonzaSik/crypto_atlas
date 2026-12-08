import assert from 'node:assert/strict'
import { makeChain, simulate, F } from '../src/components/widgets/muteslaLogic.ts'
const c = makeChain(5, 0x1234)
for (let i = 1; i <= 5; i++) assert.equal(F(c[i]), c[i - 1])
let r = simulate(c, [])
assert.ok(r.slots.every((s) => s.status === 'verified')); assert.equal(r.lastAuth, 5)
r = simulate(c, ['normal', 'lost', 'normal', 'forged', 'normal'])
assert.deepEqual(r.slots.map((s) => s.status), ['verified', 'verified-late', 'verified', 'verified-late', 'verified'])
assert.equal(r.slots[2].fApplications, 2)
assert.equal(simulate(c, ['normal','normal','normal','normal','lost']).slots[4].status, 'buffered')
console.log('mutesla ok')
