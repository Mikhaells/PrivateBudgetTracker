import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CATEGORIES_KEY,
  RESTORE_SNAPSHOT_KEY,
  STORAGE_KEY,
  TAGS_KEY,
  TYPES,
} from '../src/lib/constants.js'
import {
  clearAll,
  detectCorruptStorage,
  loadCategories,
  loadTransactions,
} from '../src/lib/store.js'

function fakeStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

function withStorage(storage, fn) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  })
  try {
    return fn()
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
}

test('loadTransactions menormalkan data lama dan membuang baris rusak', () => {
  withStorage(
    fakeStorage({
      [STORAGE_KEY]: JSON.stringify([
        {
          id: 'lama',
          type: TYPES.EXPENSE,
          amount: 'Rp 850.000',
          category: 'makanan',
          date: '2026-11-30T10:00:00',
          note: 'Belanja',
          tags: 'kebutuhan, rumah',
        },
        { id: 'lama', type: TYPES.INCOME, amount: 1000, date: '2026-11-29' },
        { id: 'nominal', type: TYPES.EXPENSE, amount: 0, date: '2026-11-30' },
        { id: 'tanggal', type: TYPES.EXPENSE, amount: 1000, date: '2026-02-31' },
      ]),
    }),
    () => {
      const transactions = loadTransactions()
      assert.equal(transactions.length, 1)
      assert.equal(transactions[0].amount, 850000)
      assert.equal(transactions[0].date, '2026-11-30')
      assert.deepEqual(transactions[0].tags, ['kebutuhan', 'rumah'])
    }
  )
})

test('loadTransactions membuang desimal pada jumlah berupa teks', () => {
  withStorage(
    fakeStorage({
      [STORAGE_KEY]: JSON.stringify([
        { id: 'a', type: TYPES.EXPENSE, amount: '1.250.000,50', date: '2026-11-30' },
        { id: 'b', type: TYPES.EXPENSE, amount: '850000.00', date: '2026-11-30' },
        { id: 'c', type: TYPES.EXPENSE, amount: 'Rp 1.250.000', date: '2026-11-30' },
      ]),
    }),
    () => {
      assert.deepEqual(
        loadTransactions().map((t) => t.amount),
        [1250000, 850000, 1250000]
      )
    }
  )
})

test('loadTransactions tidak melempar error untuk JSON "null"', () => {
  withStorage(fakeStorage({ [STORAGE_KEY]: 'null' }), () => {
    assert.deepEqual(loadTransactions(), [])
  })
})

test('loadCategories menormalkan tipe dan anggaran kategori lama', () => {
  withStorage(
    fakeStorage({
      [CATEGORIES_KEY]: JSON.stringify({
        expense: [
          { id: 'makanan', label: 'Makanan', color: '#dc2626', budget: '1.000.000' },
          { id: 'makanan', label: 'Duplikat', color: '#000000' },
        ],
        income: null,
      }),
    }),
    () => {
      const categories = loadCategories()
      assert.equal(categories.expense.length, 1)
      assert.equal(categories.expense[0].type, TYPES.EXPENSE)
      assert.equal(categories.expense[0].budget, 1000000)
      assert.deepEqual(categories.income, [])
    }
  )
})

test('loadCategories mengembalikan null untuk data yang tidak berbentuk objek', () => {
  withStorage(fakeStorage({ [CATEGORIES_KEY]: 'null' }), () => {
    assert.equal(loadCategories(), null)
  })
})

test('detectCorruptStorage menandai JSON rusak tanpa menghapusnya', () => {
  const storage = fakeStorage({
    [STORAGE_KEY]: '{',
    [TAGS_KEY]: 'bukan-json',
    [CATEGORIES_KEY]: JSON.stringify({ expense: 'rusak' }),
  })
  withStorage(storage, () => {
    assert.deepEqual(detectCorruptStorage(), {
      transactions: true,
      categories: true,
      tags: true,
    })
    assert.equal(storage.getItem(STORAGE_KEY), '{')
    assert.equal(storage.getItem(TAGS_KEY), 'bukan-json')
  })
})

test('detectCorruptStorage tidak menandai data yang belum ada', () => {
  withStorage(fakeStorage(), () => {
    assert.deepEqual(detectCorruptStorage(), {
      transactions: false,
      categories: false,
      tags: false,
    })
  })
})

test('clearAll juga menghapus snapshot restore dan melaporkan sukses', () => {
  const values = {
    [STORAGE_KEY]: '[]',
    [TAGS_KEY]: '[]',
    [CATEGORIES_KEY]: '{"expense":[],"income":[]}',
    [RESTORE_SNAPSHOT_KEY]: '{"data":{}}',
  }
  withStorage(fakeStorage(values), () => {
    assert.equal(clearAll(), true)
    for (const key of Object.keys(values)) {
      assert.equal(globalThis.localStorage.getItem(key), null)
    }
  })
})
