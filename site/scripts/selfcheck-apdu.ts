import assert from 'node:assert/strict'
import { build, fromHex, parseCommand, parseResponse, swInfo, toHex } from '../src/components/widgets/apduLogic.ts'

const sel = build({ cla: 0, ins: 0xa4, p1: 4, p2: 0, data: [0xa0, 0, 0, 0, 3, 0x10, 0x10], le: null })
assert.equal(toHex(sel as number[]), '00 A4 04 00 07 A0 00 00 00 03 10 10')
const p = parseCommand(sel as number[])
assert.ok(p.ok && p.case === 3 && p.lc === 7 && p.cmd.data.length === 7)
assert.ok((parseCommand([0, 0xb0, 0, 0, 0]) as any).cmd.le === 256) // Le 00 = 256
assert.equal((parseCommand([0, 0x84, 0, 0]) as any).case, 1)
assert.equal((parseCommand([0, 0x20, 0, 1, 2, 1, 2, 9]) as any).case, 4)
assert.equal(parseCommand([0, 0x20, 0, 1, 3, 1]).ok, false)
assert.equal(typeof build({ cla: 0, ins: 0, p1: 0, p2: 0, data: new Array(256).fill(0), le: null }), 'string')
assert.deepEqual(build({ cla: 0, ins: 0xb0, p1: 0, p2: 0, data: [], le: 256 }), [0, 0xb0, 0, 0, 0])
assert.equal(fromHex('00 a4 0'), null)
assert.deepEqual(fromHex('00A4'), [0, 0xa4])
assert.equal(swInfo(0x63, 0xc2).meaning, 'verification failed, 2 tries remaining')
const r = parseResponse([1, 2, 0x90, 0]) as any
assert.equal(r.sw.tone, 'good'); assert.deepEqual(r.data, [1, 2])
console.log('apdu ok')
