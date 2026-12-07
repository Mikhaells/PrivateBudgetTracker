import assert from 'node:assert/strict'
import test from 'node:test'
import { toCSV } from '../src/lib/export.js'

test('toCSV mengamankan formula dan meng-escape sel', () => {
  assert.equal(toCSV('=1+1'), "'=1+1")
  assert.equal(toCSV('+1'), "'+1")
  assert.equal(toCSV('-1'), "'-1")
  assert.equal(toCSV('@cmd'), "'@cmd")
  assert.equal(toCSV('a,b'), '"a,b"')
  assert.equal(toCSV('a"b'), '"a""b"')
  assert.equal(toCSV('a\nb'), '"a\nb"')
  assert.equal(toCSV(850000), '850000')
})
