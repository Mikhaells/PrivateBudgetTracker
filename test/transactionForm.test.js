import assert from 'node:assert/strict'
import test from 'node:test'
import { TYPES } from '../src/lib/constants.js'
import { categoryList, pickCategory, toForm } from '../src/lib/transactionForm.js'

test('kategori kosong tidak memakai fallback bawaan', () => {
  const categories = { expense: [], income: [] }
  assert.deepEqual(categoryList(categories, TYPES.EXPENSE), [])
  assert.equal(pickCategory([], 'makanan'), '')
  assert.equal(toForm(null, categories).category, '')
  assert.equal(toForm({ type: TYPES.INCOME, amount: 1000, category: '' }, categories).category, '')
})

test('pickCategory mempertahankan kategori yang masih ada', () => {
  const list = [{ id: 'gaji' }, { id: 'bonus' }]
  assert.equal(pickCategory(list, 'bonus'), 'bonus')
  assert.equal(pickCategory(list, 'makanan'), 'gaji')
})

test('categoryList memakai daftar bawaan hanya bila data kategori tidak ada', () => {
  assert.ok(categoryList(undefined, TYPES.EXPENSE).length > 0)
  assert.deepEqual(categoryList({ expense: [] }, TYPES.EXPENSE), [])
})
