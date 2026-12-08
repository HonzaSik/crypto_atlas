import assert from 'node:assert/strict'
import { extend, hmac, prefixMac, toBytes, pad, toyHash } from '../src/components/widgets/lengthExtensionLogic.ts'

const key = toBytes('k3y'), msg = toBytes('amount=10'), suffix = toBytes('&amount=1000')
const tag = prefixMac(key, msg)
const f = extend(tag, key.length, msg, suffix)
assert.equal(prefixMac(key, f.forgedMsg), f.forgedTag, 'extension forges H(K||m)')
assert.equal((key.length + msg.length + f.glue.length) % 8, 0)
assert.deepEqual(pad(3).length, 5)
// same trick against HMAC must not verify
const t2 = hmac(key, msg)
const g = extend(t2, key.length, msg, suffix)
assert.notEqual(hmac(key, g.forgedMsg), g.forgedTag)
assert.notEqual(toyHash(msg), toyHash(toBytes('amount=11')))
console.log('lengthExtension ok')
