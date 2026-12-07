import assert from 'node:assert/strict'
import test from 'node:test'
import {
  budgetByCategory,
  expenseByCategory,
  filterTransactions,
  monthlyComparison,
  periodLabel,
  summarize,
} from '../src/lib/analytics.js'
import { TYPES } from '../src/lib/constants.js'
import {
  daysAgoISO,
  endOfMonthISO,
  monthLabel,
  presetRange,
  startOfMonthISO,
  todayISO,
} from '../src/lib/format.js'

const categories = {
  expense: [
    {
      id: 'makanan',
      type: TYPES.EXPENSE,
      label: 'Makanan & Minuman',
      color: '#dc2626',
      budget: 500000,
    },
  ],
  income: [],
}

test('filterTransactions menyaring tipe:kategori, rentang tanggal, dan tag', () => {
  const list = [
    { id: 'a', type: TYPES.EXPENSE, category: 'lainnya', date: '2026-11-05', note: 'Sayur', tags: ['pasar'] },
    { id: 'b', type: TYPES.INCOME, category: 'lainnya', date: '2026-11-05', note: 'Jual', tags: [] },
    { id: 'c', type: TYPES.EXPENSE, category: 'lainnya', date: '2026-10-31', note: '', tags: ['pasar'] },
  ]
  const base = { type: 'all', category: 'all', from: '', to: '', search: '', preset: 'all' }
  const ids = (filters) => filterTransactions(list, { ...base, ...filters }).map((t) => t.id)

  assert.deepEqual(ids({ category: 'expense:lainnya' }), ['a', 'c'])
  assert.deepEqual(ids({ category: 'lainnya' }), ['a', 'b', 'c'])
  assert.deepEqual(ids({ from: '2026-11-01', to: '2026-11-05' }), ['a', 'b'])
  assert.deepEqual(ids({ search: ' PASAR ' }), ['a', 'c'])

  const colonCategory = [
    { id: 'd', type: TYPES.EXPENSE, category: 'food:snack', date: '2026-11-05' },
  ]
  assert.deepEqual(
    filterTransactions(colonCategory, { ...base, category: 'expense:food:snack' }).map((t) => t.id),
    ['d']
  )
})

test('periodLabel menamai periode ringkasan dan menandai filter tambahan', () => {
  const base = { type: 'all', category: 'all', from: '', to: '', search: '', preset: 'all' }
  assert.equal(periodLabel(base), 'Semua waktu')
  assert.equal(
    periodLabel({ ...base, preset: 'bulan', ...presetRange('bulan') }),
    monthLabel(startOfMonthISO().slice(0, 7))
  )
  assert.equal(
    periodLabel({ ...base, preset: '7d', ...presetRange('7d') }),
    '7 hari terakhir'
  )
  assert.match(
    periodLabel({ ...base, preset: '7d', from: '2026-01-02', to: '2026-01-31' }),
    /^2 Jan 2026 – 31 Jan 2026$/
  )
  assert.equal(periodLabel({ ...base, type: TYPES.EXPENSE }), 'Semua waktu · terfilter')

  assert.deepEqual(presetRange('7d'), { from: daysAgoISO(6), to: todayISO() })
  assert.deepEqual(presetRange('bulan'), { from: startOfMonthISO(), to: endOfMonthISO() })
})

test('summarize menjumlahkan nominal angka dan string', () => {
  const summary = summarize([
    { type: TYPES.INCOME, amount: '1000' },
    { type: TYPES.EXPENSE, amount: 250 },
    { type: TYPES.EXPENSE, amount: 'rusak' },
  ])
  assert.deepEqual(summary, { income: 1000, expense: 250 })
})

test('budgetByCategory hanya menghitung pengeluaran pada bulan yang diminta', () => {
  const rows = budgetByCategory(
    [
      { type: TYPES.EXPENSE, amount: 100000, category: 'makanan', date: '2026-11-01' },
      { type: TYPES.EXPENSE, amount: 50000, category: 'makanan', date: '2026-10-31' },
      { type: TYPES.EXPENSE, amount: 25000, category: 'lainnya', date: '2026-11-02' },
      { type: TYPES.INCOME, amount: 999, category: 'makanan', date: '2026-11-03' },
    ],
    categories,
    '2026-11'
  )

  assert.equal(rows.length, 1)
  assert.equal(rows[0].spent, 100000)
  assert.equal(rows[0].remaining, 400000)
  assert.equal(rows[0].pct, 0.2)
})

test('expenseByCategory memakai label kategori dan fallback untuk kategori asing', () => {
  const rows = expenseByCategory(
    [
      { type: TYPES.EXPENSE, amount: 10, category: 'makanan' },
      { type: TYPES.EXPENSE, amount: 5, category: 'baru' },
    ],
    categories
  )

  assert.equal(rows[0].label, 'Makanan & Minuman')
  assert.equal(rows[1].label, 'baru')
  assert.match(rows[1].color, /^#[0-9a-f]{6}$/i)
})

test('monthlyComparison melewati tanggal yang tidak valid', () => {
  const monthly = monthlyComparison([
    { type: TYPES.EXPENSE, amount: 100, date: '2026-11-01' },
    { type: TYPES.EXPENSE, amount: 999, date: 'bukan-tanggal' },
    { type: TYPES.INCOME, amount: 50, date: '2026-12-01' },
  ])

  assert.equal(monthly.labels.length, 2)
  assert.deepEqual(monthly.income, [0, 50])
  assert.deepEqual(monthly.expense, [100, 0])
})
