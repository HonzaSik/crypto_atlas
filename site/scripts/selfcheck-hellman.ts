import assert from 'node:assert/strict'
import { makeF, buildTable, covered, lookup, N } from '../src/components/widgets/hellmanLogic.ts'
const f = makeF(3), t = 8, ch = buildTable(f, 20, t, 5)
for (const c of ch) { assert.equal(c.path.length, t + 1); for (let j = 0; j < t; j++) assert.equal(c.path[j + 1], f[c.path[j]]) }
const cov = covered(ch)
let hit = 0
for (let k = 0; k < N; k++) {
  const r = lookup(f, ch, t, k)
  if (r.found) { assert.equal(f[r.key!], f[k]); hit++ }
  if (cov.has(k)) assert.ok(r.found, 'covered key must be found')
}
assert.ok(hit >= cov.size)
console.log('hellman ok', cov.size, hit)
