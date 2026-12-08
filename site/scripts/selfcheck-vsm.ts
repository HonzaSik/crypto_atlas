import assert from 'node:assert/strict'
import { blockedAt, trace } from '../src/components/widgets/vsmLogic.ts'
assert.equal(blockedAt('knownKey', false), -1)
assert.equal(blockedAt('knownKey', true), 1)
assert.equal(blockedAt('twoTime', true), 1)
assert.equal(trace('knownKey').length, 4)
assert.equal(trace('twoTime')[1].reply, 'E_KPD(PAN)')
console.log('vsm ok')
