import {
  CATEGORIES_KEY,
  LIMITS,
  RESTORE_SNAPSHOT_KEY,
  SEEDED_KEY,
  STORAGE_KEY,
  TAGS_KEY,
  TYPES,
} from './constants.js'
import { daysAgoISO, isValidISODate } from './format.js'

const FALLBACK_COLOR = '#5c6d63'

function safeJsonParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function readStorage(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

export function toText(value, max = 200) {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  const text = String(value).trim()
  return text.length > max ? text.slice(0, max) : text
}

// Menerima angka maupun string lama seperti "Rp 850.000" atau "1.250.000,50".
export function toAmount(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0
  }
  if (typeof value !== 'string') return 0
  const cleaned = value.trim()
  if (!cleaned || cleaned.startsWith('-')) return 0
  // Buang desimal (",50" / ".00") agar tidak ikut terbaca sebagai digit rupiah.
  const digits = cleaned.replace(/[.,]\d{1,2}$/, '').replace(/[^\d]/g, '')
  if (!digits) return 0
  const amount = Number(digits)
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

export function toColor(value) {
  const color = toText(value, 20)
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : FALLBACK_COLOR
}

function normalizeTags(value) {
  const items = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : []
  const tags = []
  for (const item of items) {
    const tag = toText(item, LIMITS.tag)
    if (tag && !tags.includes(tag)) tags.push(tag)
    if (tags.length >= LIMITS.tags) break
  }
  return tags
}

export function normalizeTransaction(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const type = raw.type === TYPES.INCOME ? TYPES.INCOME : raw.type === TYPES.EXPENSE ? TYPES.EXPENSE : null
  if (!type) return null
  const amount = toAmount(raw.amount)
  if (!amount) return null
  const date = typeof raw.date === 'string' ? raw.date.trim().slice(0, 10) : ''
  if (!isValidISODate(date)) return null

  const createdAt = Number(raw.createdAt)
  return {
    id: toText(raw.id, LIMITS.id) || uid(),
    type,
    amount,
    category: toText(raw.category, LIMITS.id) || 'lainnya',
    date,
    note: toText(raw.note, LIMITS.note),
    tags: normalizeTags(raw.tags),
    createdAt: Number.isFinite(createdAt) && createdAt > 0 ? createdAt : new Date(`${date}T00:00:00`).getTime(),
  }
}

function writeJson(key, value) {
  const next = JSON.stringify(value)
  try {
    if (localStorage.getItem(key) === next) return true
    localStorage.setItem(key, next)
    return true
  } catch {
    return false
  }
}

export function uid() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function loadTransactions() {
  const parsed = safeJsonParse(readStorage(STORAGE_KEY), [])
  if (!Array.isArray(parsed)) return []

  const transactions = []
  const seen = new Set()
  for (const raw of parsed) {
    const transaction = normalizeTransaction(raw)
    if (!transaction || seen.has(transaction.id)) continue
    seen.add(transaction.id)
    transactions.push(transaction)
  }
  return transactions
}

export function saveTransactions(transactions) {
  return writeJson(STORAGE_KEY, transactions)
}

export function loadTags() {
  const parsed = safeJsonParse(readStorage(TAGS_KEY), [])
  if (!Array.isArray(parsed)) return []

  const tags = []
  for (const item of parsed) {
    const tag = toText(item, LIMITS.tag)
    if (tag && !tags.includes(tag)) tags.push(tag)
  }
  return tags
}

export function saveTags(tags) {
  return writeJson(TAGS_KEY, tags)
}

export function loadCategories() {
  const parsed = safeJsonParse(readStorage(CATEGORIES_KEY), null)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  if (!Array.isArray(parsed.expense) && !Array.isArray(parsed.income)) return null

  const output = { [TYPES.EXPENSE]: [], [TYPES.INCOME]: [] }
  for (const type of [TYPES.EXPENSE, TYPES.INCOME]) {
    const list = Array.isArray(parsed[type]) ? parsed[type] : []
    const seen = new Set()
    for (const raw of list) {
      const category = normalizeCategory(raw, type)
      if (!category || seen.has(category.id)) continue
      seen.add(category.id)
      output[type].push(category)
    }
  }
  return output
}

export function normalizeCategory(raw, type) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const id = toText(raw.id, LIMITS.id)
  if (!id) return null
  const category = {
    id,
    type,
    label: toText(raw.label, LIMITS.label) || id,
    color: toColor(raw.color),
  }
  const icon = toText(raw.icon, 40)
  if (icon) category.icon = icon
  if (type === TYPES.EXPENSE) category.budget = toAmount(raw.budget)
  return category
}

export function saveCategories(categories) {
  return writeJson(CATEGORIES_KEY, categories)
}

function isCorruptJson(key, isValid) {
  const raw = readStorage(key)
  if (raw === null) return false
  try {
    return !isValid(JSON.parse(raw))
  } catch {
    return true
  }
}

// Membedakan "belum ada data" dari "data ada tetapi rusak". Data rusak tidak
// boleh dianggap kosong lalu ditimpa oleh efek simpan.
export function detectCorruptStorage() {
  return {
    transactions: isCorruptJson(STORAGE_KEY, Array.isArray),
    categories: isCorruptJson(
      CATEGORIES_KEY,
      (value) =>
        Boolean(value) &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        (Array.isArray(value[TYPES.EXPENSE]) || Array.isArray(value[TYPES.INCOME]))
    ),
    tags: isCorruptJson(TAGS_KEY, Array.isArray),
  }
}

export function clearAll() {
  const keys = [STORAGE_KEY, TAGS_KEY, CATEGORIES_KEY, RESTORE_SNAPSHOT_KEY]
  const previous = new Map()
  try {
    for (const key of keys) previous.set(key, localStorage.getItem(key))
    for (const key of keys) localStorage.removeItem(key)
    return true
  } catch {
    // Kembalikan nilai yang sempat terhapus agar data tidak setengah hilang.
    for (const [key, value] of previous) {
      try {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      } catch {
        // noop
      }
    }
    return false
  }
}

export function isSeeded() {
  return readStorage(SEEDED_KEY) === '1'
}

export function markSeeded() {
  try {
    localStorage.setItem(SEEDED_KEY, '1')
    return true
  } catch {
    return false
  }
}

function currentMonthDaysAgo(offset) {
  const now = new Date()
  const maxOffset = Math.max(now.getDate() - 1, 0)
  return daysAgoISO(Math.min(offset, maxOffset))
}

// Contoh data agar grafik dan anggaran tidak kosong saat pertama kali dibuka.
export function createSeedTransactions() {
  return [
    { id: uid(), type: TYPES.INCOME, amount: 7500000, category: 'gaji', date: daysAgoISO(18), note: 'Gaji bulanan', tags: ['rutin'], createdAt: Date.now() },
    { id: uid(), type: TYPES.INCOME, amount: 1500000, category: 'freelance', date: daysAgoISO(9), note: 'Project landing page', tags: ['side-job'], createdAt: Date.now() },
    { id: uid(), type: TYPES.INCOME, amount: 250000, category: 'bonus', date: currentMonthDaysAgo(4), note: 'Bonus performa', tags: ['performa'], createdAt: Date.now() },
    { id: uid(), type: TYPES.EXPENSE, amount: 850000, category: 'makanan', date: currentMonthDaysAgo(2), note: 'Belanja bulanan', tags: ['kebutuhan'], createdAt: Date.now() },
    { id: uid(), type: TYPES.EXPENSE, amount: 350000, category: 'makanan', date: currentMonthDaysAgo(1), note: 'Makan di luar', tags: ['harian'], createdAt: Date.now() },
    { id: uid(), type: TYPES.EXPENSE, amount: 400000, category: 'transportasi', date: currentMonthDaysAgo(3), note: 'Top up e-money', tags: ['bensin'], createdAt: Date.now() },
    { id: uid(), type: TYPES.EXPENSE, amount: 1200000, category: 'tagihan', date: currentMonthDaysAgo(4), note: 'Listrik & internet', tags: ['rumah'], createdAt: Date.now() },
    { id: uid(), type: TYPES.EXPENSE, amount: 300000, category: 'hiburan', date: currentMonthDaysAgo(3), note: 'Streaming + tiket', tags: ['liburan'], createdAt: Date.now() },
    { id: uid(), type: TYPES.EXPENSE, amount: 200000, category: 'kesehatan', date: currentMonthDaysAgo(5), note: 'Vitamin', tags: ['kebutuhan'], createdAt: Date.now() },
    { id: uid(), type: TYPES.EXPENSE, amount: 500000, category: 'pendidikan', date: daysAgoISO(10), note: 'Kursus online', tags: ['belajar'], createdAt: Date.now() },
  ]
}
