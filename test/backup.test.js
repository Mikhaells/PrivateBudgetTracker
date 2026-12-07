import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BACKUP_APP_ID,
  applyBackup,
  buildBackup,
  dataHash,
  parseBackupText,
  writeBackupToStorage,
} from '../src/lib/backup.js'
import {
  CATEGORIES_KEY,
  LIMITS,
  SEEDED_KEY,
  STORAGE_KEY,
  TAGS_KEY,
  TYPES,
} from '../src/lib/constants.js'

const sampleData = {
  transactions: [
    {
      id: 't1',
      type: TYPES.EXPENSE,
      amount: 850000,
      category: 'makanan',
      date: '2026-11-30',
      note: 'Belanja bulanan',
      tags: ['kebutuhan'],
      createdAt: 1000,
    },
  ],
  categories: {
    expense: [
      { id: 'makanan', type: TYPES.EXPENSE, label: 'Makanan & Minuman', color: '#dc2626', budget: 1000000 },
    ],
    income: [],
  },
  tags: ['kebutuhan'],
}

test('buildBackup lalu parseBackupText menghasilkan data yang sama', () => {
  const built = buildBackup(sampleData)
  assert.equal(built.app, BACKUP_APP_ID)

  const parsed = parseBackupText(JSON.stringify(built))
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.warnings, [])
  assert.deepEqual(parsed.backup.data, sampleData)
})

test('dataHash stabil dan berubah saat isi berubah', () => {
  const hash = dataHash(sampleData)
  assert.equal(dataHash(sampleData), hash)
  assert.notEqual(dataHash({ ...sampleData, tags: ['lain'] }), hash)
  assert.notEqual(dataHash({ ...sampleData, transactions: [] }), hash)
})

test('dataHash payload backup sama dengan data mentah untuk deteksi no-op', () => {
  assert.equal(dataHash(buildBackup(sampleData).data), dataHash(sampleData))
})

test('dataHash stabil terhadap urutan kunci objek', () => {
  assert.equal(
    dataHash({ a: 1, b: { c: 2, d: 3 }, list: [{ x: 1, y: 2 }] }),
    dataHash({ list: [{ y: 2, x: 1 }], b: { d: 3, c: 2 }, a: 1 })
  )
})

test('parseBackupText menerima format lama berupa array transaksi', () => {
  const parsed = parseBackupText(JSON.stringify(sampleData.transactions))
  assert.equal(parsed.ok, true)
  assert.match(parsed.warnings.join(' '), /format lama/i)
  assert.equal(parsed.backup.data.categories, null)
  assert.deepEqual(parsed.backup.data.tags, ['kebutuhan'])
})

test('parseBackupText memvalidasi tanggal, ID duplikat, dan batas teks', () => {
  const manyTags = Array.from({ length: LIMITS.tags + 5 }, (_, i) => `tag-${i}`)
  const longTag = 'y'.repeat(LIMITS.tag + 5)
  const longNote = 'x'.repeat(LIMITS.note + 25)
  const raw = {
    app: BACKUP_APP_ID,
    version: 1,
    data: {
      transactions: [
        { id: 'bad-date', type: TYPES.EXPENSE, amount: 1000, date: '2026-02-31' },
        {
          id: 'dup',
          type: TYPES.EXPENSE,
          amount: '850.000',
          category: 'makanan',
          date: '2026-11-30',
          note: longNote,
          tags: [...manyTags, longTag],
        },
        { id: 'dup', type: TYPES.INCOME, amount: 1000, date: '2026-11-29' },
        { id: 'bad-amount', type: TYPES.EXPENSE, amount: 0, date: '2026-11-30' },
      ],
      tags: [...Array.from({ length: 30 }, (_, i) => `global-${i}`), 'z'.repeat(LIMITS.tag + 3)],
    },
  }

  const parsed = parseBackupText(JSON.stringify(raw))
  assert.equal(parsed.ok, true)
  assert.equal(parsed.backup.data.transactions.length, 1)

  const transaction = parsed.backup.data.transactions[0]
  assert.equal(transaction.amount, 850000)
  assert.equal(transaction.note.length, LIMITS.note)
  assert.equal(transaction.tags.length, LIMITS.tags)
  assert.equal(parsed.backup.data.tags.length, 31)

  const warnings = parsed.warnings.join(' ')
  assert.match(warnings, /2 transaksi dilewati/)
  assert.match(warnings, /1 transaksi dilewati karena ID-nya duplikat/)
  assert.match(warnings, /catatan dipotong/)
  assert.match(warnings, /tag yang dipotong/)
  assert.match(warnings, /daftar saran dipotong/)
})

test('parseBackupText menolak teks yang bukan JSON', () => {
  const parsed = parseBackupText('{')
  assert.equal(parsed.ok, false)
  assert.equal(parsed.error, 'File bukan JSON yang valid.')
})

test('applyBackup memakai kategori lama bila backup tidak membawanya', () => {
  const current = { transactions: [], categories: sampleData.categories, tags: [] }
  const applied = applyBackup({
    current,
    incoming: { transactions: [], categories: null, tags: [] },
  })
  assert.equal(applied.categories, current.categories)
})

test('parseBackupText melewati jumlah lebih dari 12 digit', () => {
  const raw = {
    app: BACKUP_APP_ID,
    version: 1,
    data: {
      transactions: [
        {
          id: 'besar',
          type: TYPES.EXPENSE,
          amount: 1_000_000_000_000,
          category: 'makanan',
          date: '2026-11-30',
        },
        { id: 'aman', type: TYPES.EXPENSE, amount: 999_999_999_999, date: '2026-11-30' },
      ],
    },
  }

  const parsed = parseBackupText(JSON.stringify(raw))
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.backup.data.transactions.map((t) => t.id), ['aman'])
  assert.match(parsed.warnings.join(' '), /1 transaksi dilewati karena jumlahnya melebihi 12 digit/)
})

test('parseBackupText mempertahankan kategori kosong bila field kategori ada', () => {
  const built = buildBackup({ transactions: [], categories: { expense: [], income: [] }, tags: [] })
  const parsed = parseBackupText(JSON.stringify(built))
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.backup.data.categories, { expense: [], income: [] })
})

test('applyBackup memakai kategori kosong dari backup, bukan kategori lama', () => {
  const current = { transactions: [], categories: sampleData.categories, tags: [] }
  const applied = applyBackup({
    current,
    incoming: { transactions: [], categories: { expense: [], income: [] }, tags: [] },
  })
  assert.deepEqual(applied.categories, { expense: [], income: [] })
})

test('writeBackupToStorage memulihkan semua kunci jika satu tulisan gagal', () => {
  const values = new Map([
    [STORAGE_KEY, JSON.stringify([{ id: 'lama' }])],
    [CATEGORIES_KEY, JSON.stringify(sampleData.categories)],
    [TAGS_KEY, JSON.stringify(['lama'])],
    [SEEDED_KEY, '1'],
  ])
  let failOnce = true
  const fakeStorage = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => {
      if (failOnce && key === TAGS_KEY) {
        failOnce = false
        throw new Error('Penyimpanan penuh')
      }
      values.set(key, value)
    },
    removeItem: (key) => values.delete(key),
  }

  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    value: fakeStorage,
    configurable: true,
    writable: true,
  })

  try {
    assert.throws(
      () =>
        writeBackupToStorage({
          transactions: [],
          categories: { expense: [], income: [] },
          tags: [],
        }),
      /Penyimpanan penuh/
    )
    assert.equal(values.get(STORAGE_KEY), JSON.stringify([{ id: 'lama' }]))
    assert.equal(values.get(CATEGORIES_KEY), JSON.stringify(sampleData.categories))
    assert.equal(values.get(TAGS_KEY), JSON.stringify(['lama']))
    assert.equal(values.get(SEEDED_KEY), '1')
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
})
