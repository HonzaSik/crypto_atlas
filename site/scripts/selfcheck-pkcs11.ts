import assert from 'node:assert/strict'
import { run, type Cfg } from '../src/components/widgets/pkcs11Logic.ts'
const base: Cfg = { kWrap: true, kDecrypt: true, kEncrypt: false, kUnwrap: false, sSensitive: true, sExtractable: true, sWrapWithTrusted: false, kTrusted: false, separation: false }
assert.equal(run(base, 'wrapDecrypt').leaked, true)
assert.equal(run({ ...base, separation: true }, 'wrapDecrypt').leaked, false)
assert.equal(run({ ...base, sExtractable: false }, 'wrapDecrypt').steps.length, 2)
assert.equal(run({ ...base, sWrapWithTrusted: true }, 'wrapDecrypt').leaked, false)
assert.equal(run({ ...base, sWrapWithTrusted: true, kTrusted: true }, 'wrapDecrypt').leaked, true) // trusted K that also decrypts still leaks: separation is the real fix
assert.equal(run({ ...base, kWrap: false, kDecrypt: false }, 'wrapDecrypt').leaked, false)
const dual = { ...base, kEncrypt: true, kUnwrap: true }
assert.equal(run(dual, 'encryptUnwrap').leaked, true)
assert.equal(run({ ...dual, separation: true }, 'encryptUnwrap').leaked, false)
console.log('pkcs11 ok')
