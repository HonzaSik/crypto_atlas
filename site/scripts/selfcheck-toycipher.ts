import assert from 'node:assert/strict'
import { encBlock, decBlock, encryptBlocks, decryptBlocks, strToBlocks, blockToStr, ctrBlock } from '../src/components/widgets/toyCipherLogic.ts'
import { vonNeumann, genBits, frac1 } from '../src/components/widgets/vonNeumannLogic.ts'

const key = 0xdeadbeef
for (const b of [0, 1, 0xffffffff, 0x12345678]) assert.equal(decBlock(encBlock(b, key), key), b)
const P = strToBlocks('PAY 0100 USD TO BOB.')
assert.equal(P.length, 5)
for (const m of ['ECB', 'CBC', 'CTR'] as const) {
  const C = encryptBlocks(m, P, key, 0x1234)
  assert.deepEqual(decryptBlocks(m, C, key, 0x1234), P)
}
// ECB leaks equality, CBC/CTR do not
const same = [7, 7, 7, 9]
const e = encryptBlocks('ECB', same, key, 5)
assert.equal(e[0], e[1]); assert.notEqual(e[0], e[3])
for (const m of ['CBC', 'CTR'] as const) { const c = encryptBlocks(m, same, key, 5); assert.notEqual(c[0], c[1]) }
// CBC: flip bit in C_1 => P_1 garbled, P_2 same bit flipped, P_3.. intact
const C = encryptBlocks('CBC', P, key, 0x1234)
const Cf = C.slice(); Cf[1] = (Cf[1] ^ 0x100) >>> 0
const Pf = decryptBlocks('CBC', Cf, key, 0x1234)
assert.notEqual(Pf[1], P[1]); assert.equal((Pf[2] ^ P[2]) >>> 0, 0x100); assert.deepEqual(Pf.slice(3), P.slice(3)); assert.equal(Pf[0], P[0])
// CTR: only same bit flips
const Ct = encryptBlocks('CTR', P, key, 0x1234); Ct[1] = (Ct[1] ^ 0x100) >>> 0
const Pt = decryptBlocks('CTR', Ct, key, 0x1234)
assert.equal((Pt[1] ^ P[1]) >>> 0, 0x100); assert.deepEqual(Pt.filter((_, i) => i !== 1), P.filter((_, i) => i !== 1))
assert.equal(blockToStr(P[0]), 'PAY '); assert.equal(ctrBlock(1, 2), 0x10002)
// von Neumann: example from chapter
const ex = '100111001001'.split('').map(Number)
assert.deepEqual(vonNeumann(ex).out, [1, 0, 1, 0])
// independent biased source -> ~unbiased output; dependent toy source -> biased
const ind = vonNeumann(genBits(200000, 0.2, 0, 1)).out
assert.ok(Math.abs(frac1(ind) - 0.5) < 0.02)
const dep = vonNeumann(genBits(200000, 0.2, 0.5, 1)).out
assert.ok(Math.abs(frac1(dep) - 0.5) > 0.1)
console.log('selfcheck-toycipher ok')
