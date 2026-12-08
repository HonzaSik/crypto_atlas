import assert from 'node:assert/strict'
import { enc, dec, enc2, mitm, KEYS } from '../src/components/widgets/mitmLogic.ts'
for (let k = 0; k < KEYS; k++) for (let x = 0; x < 256; x++) assert.equal(dec(k, enc(k, x)), x)
const k1 = 37, k2 = 12
const pairs: [number, number][] = [17, 200, 99].map((p) => [p, enc2(k1, k2, p)])
const r = mitm(pairs)
assert.ok(r.candidates.some(([a, b]) => a === k1 && b === k2))
assert.ok(r.afterEach[0] >= r.afterEach[1] && r.afterEach[1] >= r.afterEach[2])
assert.equal(r.work.mitm, 128); assert.equal(r.work.brute, 4096)
console.log('mitm ok', r.afterEach)
