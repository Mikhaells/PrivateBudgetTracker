import assert from 'node:assert/strict'
import test from 'node:test'
import { evaluate } from '../src/lib/calculator.js'

test('evaluate tidak membulatkan di langkah tengah', () => {
  assert.equal(evaluate([10, '÷', 4, '×'], '2'), 5)
  assert.equal(evaluate([7, '÷', 2, '×'], '1000'), 3500)
  assert.equal(evaluate([100, '+', 20, '×'], '3'), 160)
})

test('evaluate mengabaikan operator yang belum diberi angka', () => {
  assert.equal(evaluate([5, '×'], ''), 5)
  assert.equal(evaluate([5, '-'], ''), 5)
})
