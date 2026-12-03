import assert from 'node:assert/strict'
import test from 'node:test'
import { budgetByCategory } from '../src/lib/analytics.js'
import { TYPES } from '../src/lib/constants.js'
import { formatCurrency, monthLabel } from '../src/lib/format.js'
import { buildSummaryText } from '../src/lib/share.js'

const month = '2026-12'

function makeCategories(budget) {
  return {
    expense: [{ id: 'makanan', type: TYPES.EXPENSE, label: 'Makanan', color: '#dc2626', budget }],
    income: [],
  }
}

test('buildSummaryText memakai total bulan yang diminta saja', () => {
  const transactions = [
    { type: TYPES.INCOME, amount: 7500000, category: 'gaji', date: '2026-12-01' },
    { type: TYPES.EXPENSE, amount: 150000, category: 'makanan', date: '2026-12-02' },
    { type: TYPES.EXPENSE, amount: 999000, category: 'makanan', date: '2026-11-30' },
  ]
  const rows = budgetByCategory(transactions, makeCategories(500000), month)

  const text = buildSummaryText({ month, transactions, rows })

  assert.match(text, new RegExp(`Ringkasan ${monthLabel(month)}`))
  assert.ok(text.includes(`Pengeluaran: ${formatCurrency(150000)}`))
  assert.ok(text.includes(`Pemasukan: ${formatCurrency(7500000)}`))
  assert.ok(text.includes(`Saldo: ${formatCurrency(7350000)}`))
  assert.ok(text.includes(`Makanan: terpakai ${formatCurrency(150000)} dari ${formatCurrency(500000)}`))
  assert.ok(!text.includes(formatCurrency(999000)))
})

test('buildSummaryText menandai anggaran lewat dan hampir habis', () => {
  const over = budgetByCategory(
    [{ type: TYPES.EXPENSE, amount: 150000, category: 'makanan', date: '2026-12-02' }],
    makeCategories(100000),
    month
  )
  const overText = buildSummaryText({ month, transactions: [], rows: over })
  assert.ok(overText.includes(`lebih ${formatCurrency(50000)}`))
  assert.ok(overText.includes('150%'))
  assert.ok(overText.includes('🔴'))

  const warning = budgetByCategory(
    [{ type: TYPES.EXPENSE, amount: 85000, category: 'makanan', date: '2026-12-02' }],
    makeCategories(100000),
    month
  )
  const warningText = buildSummaryText({ month, transactions: [], rows: warning })
  assert.ok(warningText.includes('⚠️'))
  assert.ok(warningText.includes('85%'))
})

test('buildSummaryText memberi tahu bila belum ada anggaran kategori', () => {
  const text = buildSummaryText({ month, transactions: [], rows: [] })
  assert.ok(text.includes('Belum ada anggaran kategori untuk bulan ini.'))
})
