import assert from 'node:assert/strict'
import { validate, type Cert } from '../src/components/widgets/certPathLogic.ts'

const mk = (f: Record<number, Cert['faults']> = {}): Cert[] => [
  { subject: 'Int1', issuer: 'Root', isCA: true, faults: f[0] ?? [] },
  { subject: 'Int2', issuer: 'Int1', isCA: true, faults: f[1] ?? [] },
  { subject: 'www.example.com', issuer: 'Int2', isCA: false, faults: f[2] ?? [] },
]
assert.equal(validate('Root', mk(), 'www.example.com').valid, true)
assert.equal(validate('Root', mk({ 1: ['expired'] }), 'h').failed?.check, 'validity')
assert.equal(validate('Root', mk({ 1: ['expired'] }), 'h').failed?.cert, 1)
assert.equal(validate('Root', mk({ 0: ['notCA'] }), 'h').failed?.check, 'basicConstraints / pathLen')
assert.equal(validate('Root', mk({ 0: ['pathLen0'] }), 'h').failed?.check, 'basicConstraints / pathLen')
assert.equal(validate('Root', mk({ 2: ['wrongIssuer'] }), 'h').failed?.check, 'name chaining')
assert.equal(validate('Root', mk({ 2: ['wrongHost'] }), 'h').hostOk, false)
// earlier failure wins: Int1 fault reported before leaf fault
assert.equal(validate('Root', mk({ 0: ['badSig'], 2: ['revoked'] }), 'h').failed?.cert, 0)
console.log('certPath ok')
