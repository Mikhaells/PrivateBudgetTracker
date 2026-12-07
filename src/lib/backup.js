import {
  CATEGORIES_KEY,
  LIMITS,
  SEEDED_KEY,
  STORAGE_KEY,
  TAGS_KEY,
  TYPES,
} from './constants.js'
import { MAX_AMOUNT_DIGITS, hasTooManyAmountDigits } from './format.js'
import { normalizeCategory, normalizeTransaction, toText } from './store.js'

export const BACKUP_APP_ID = 'private-budget-tracker'
export const BACKUP_VERSION = 1

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function tagItems(value) {
  if (Array.isArray(value)) return value
  return typeof value === 'string' ? value.split(',') : []
}

function toTags(value, onTruncate) {
  const tags = []
  let truncated = false
  for (const item of tagItems(value)) {
    const raw = typeof item === 'string' || typeof item === 'number' ? String(item).trim() : ''
    if (!raw) continue
    const tag = toText(raw, LIMITS.tag)
    if (tag.length !== raw.length) truncated = true
    if (!tags.includes(tag)) {
      if (tags.length < LIMITS.tags) tags.push(tag)
      else truncated = true
    }
  }
  if (truncated) onTruncate?.()
  return tags
}

// Daftar saran tag global tidak dibatasi 25; batas itu hanya untuk tag
// per transaksi. Menyaring semua tag unik di sini menghindari saran hilang.
function toTagList(value, onTruncate) {
  const tags = []
  let truncated = false
  for (const item of tagItems(value)) {
    const raw = typeof item === 'string' || typeof item === 'number' ? String(item).trim() : ''
    if (!raw) continue
    const tag = toText(raw, LIMITS.tag)
    if (tag.length !== raw.length) truncated = true
    if (tag && !tags.includes(tag)) tags.push(tag)
  }
  if (truncated) onTruncate?.()
  return tags
}

// Normalisasi sama dengan LocalStorage (store.js); di sini hanya mencatat apa yang dipotong.
function normalizeBackupTransaction(raw, stats) {
  if (hasTooManyAmountDigits(raw?.amount)) {
    stats.amounts += 1
    return null
  }
  const transaction = normalizeTransaction(raw)
  if (!transaction) return null
  if (typeof raw.note === 'string' && raw.note.trim().length > LIMITS.note) stats.notes += 1
  toTags(raw.tags, () => {
    stats.tags += 1
  })
  return transaction
}

function normalizeCategories(raw, warnings, stats) {
  if (!isPlainObject(raw)) return null
  const hasTypeList = [TYPES.EXPENSE, TYPES.INCOME].some((type) => raw[type] !== undefined)
  const output = { [TYPES.EXPENSE]: [], [TYPES.INCOME]: [] }
  let invalid = 0

  for (const type of [TYPES.EXPENSE, TYPES.INCOME]) {
    const list = Array.isArray(raw[type]) ? raw[type] : []
    const seen = new Set()
    for (const item of list) {
      const category = normalizeCategory(item, type)
      if (!category || seen.has(category.id)) {
        invalid += 1
        continue
      }
      seen.add(category.id)
      if (typeof item.label === 'string' && item.label.trim().length > LIMITS.label) stats.labels += 1
      output[type].push(category)
    }
  }

  if (invalid) warnings.push(`${invalid} kategori dilewati karena formatnya tidak valid.`)
  // File yang membawa field kategori (termasuk kosong) dipertahankan apa adanya.
  return hasTypeList ? output : null
}

function sortTransactions(transactions) {
  return [...transactions].sort((a, b) =>
    a.date === b.date ? (b.createdAt || 0) - (a.createdAt || 0) : a.date < b.date ? 1 : -1
  )
}

function normalizeData(data, warnings) {
  const rawTransactions = Array.isArray(data.transactions) ? data.transactions : []
  const transactions = []
  const seenIds = new Set()
  const stats = { notes: 0, tags: 0, labels: 0, amounts: 0 }
  let invalid = 0
  let duplicates = 0

  for (const raw of rawTransactions) {
    const transaction = normalizeBackupTransaction(raw, stats)
    if (!transaction) {
      invalid += 1
      continue
    }
    if (seenIds.has(transaction.id)) {
      duplicates += 1
      continue
    }
    seenIds.add(transaction.id)
    transactions.push(transaction)
  }

  if (invalid) warnings.push(`${invalid} transaksi dilewati karena formatnya tidak valid.`)
  if (stats.amounts) {
    warnings.push(
      `${stats.amounts} transaksi dilewati karena jumlahnya melebihi ${MAX_AMOUNT_DIGITS} digit.`
    )
  }
  if (duplicates) warnings.push(`${duplicates} transaksi dilewati karena ID-nya duplikat.`)
  if (stats.notes) warnings.push(`${stats.notes} catatan dipotong menjadi ${LIMITS.note} karakter.`)
  if (stats.tags) {
    warnings.push(
      `${stats.tags} transaksi memiliki tag yang dipotong (maksimal ${LIMITS.tags} tag, ${LIMITS.tag} karakter per tag).`
    )
  }

  const categories = normalizeCategories(data.categories, warnings, stats)
  if (stats.labels) warnings.push(`${stats.labels} nama kategori dipotong menjadi ${LIMITS.label} karakter.`)
  const tagWarnings = { truncated: false }
  const tagSource = Array.isArray(data.tags)
    ? data.tags
    : transactions.flatMap((transaction) => transaction.tags)
  const tags = toTagList(tagSource, () => {
    tagWarnings.truncated = true
  })
  if (tagWarnings.truncated) {
    warnings.push(`Beberapa tag di daftar saran dipotong menjadi ${LIMITS.tag} karakter.`)
  }

  if (categories) {
    const unknown = transactions.filter(
      (transaction) => !categories[transaction.type].some((category) => category.id === transaction.category)
    ).length
    if (unknown) {
      warnings.push(
        `${unknown} transaksi memakai kategori yang tidak ada di file ini; namanya akan tampil apa adanya.`
      )
    }
  }

  return { transactions: sortTransactions(transactions), categories, tags }
}

export function backupCounts(data) {
  return {
    transactions: data.transactions?.length || 0,
    categories:
      (data.categories?.[TYPES.EXPENSE]?.length || 0) +
      (data.categories?.[TYPES.INCOME]?.length || 0),
    tags: data.tags?.length || 0,
  }
}

// JSON kanonik: urutan kunci objek tidak memengaruhi hash. Urutan array tetap
// dipertahankan karena urutan transaksi memang bagian dari data.
function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(',')}]`
  const parts = []
  for (const key of Object.keys(value).sort()) {
    if (value[key] === undefined) continue
    parts.push(`${JSON.stringify(key)}:${stableStringify(value[key])}`)
  }
  return `{${parts.join(',')}}`
}

// Hash kecil untuk mendeteksi perubahan data tanpa menyimpan JSON penuh.
export function dataHash(data) {
  const text = stableStringify(data)
  let a = 0x811c9dc5
  let b = 0x9e3779b9
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    a = Math.imul(a ^ code, 0x01000193)
    b = Math.imul(b ^ code, 0x85ebca6b)
  }
  return `${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`
}

export function buildBackup({ transactions, categories, tags }) {
  const data = { transactions, categories, tags }
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    counts: backupCounts(data),
    data,
  }
}

export function parseBackupText(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { ok: false, error: 'File backup kosong.' }
  }

  let raw
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, error: 'File bukan JSON yang valid.' }
  }

  const warnings = []
  let envelope

  if (Array.isArray(raw)) {
    // Format lama: file hanya berisi array transaksi.
    envelope = { version: BACKUP_VERSION, exportedAt: null, data: { transactions: raw } }
    warnings.push('File berisi daftar transaksi saja (format lama).')
  } else if (isPlainObject(raw)) {
    if (raw.app && raw.app !== BACKUP_APP_ID) {
      return { ok: false, error: 'File ini bukan backup Budget Tracker.' }
    }
    const version = Number(raw.version)
    if (raw.version != null && (!Number.isInteger(version) || version < 1)) {
      return { ok: false, error: 'Versi backup tidak dikenali.' }
    }
    if (Number.isInteger(version) && version > BACKUP_VERSION) {
      return {
        ok: false,
        error: 'Backup dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasi lalu coba lagi.',
      }
    }
    envelope = {
      version: Number.isInteger(version) ? version : BACKUP_VERSION,
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : null,
      data: isPlainObject(raw.data) ? raw.data : raw,
    }
  } else {
    return { ok: false, error: 'Struktur file backup tidak dikenali.' }
  }

  const data = envelope.data
  if (!isPlainObject(data)) {
    return { ok: false, error: 'Struktur data backup tidak valid.' }
  }
  if (data.transactions != null && !Array.isArray(data.transactions)) {
    return { ok: false, error: 'Daftar transaksi di file tidak valid.' }
  }
  if (data.categories != null && !isPlainObject(data.categories)) {
    return { ok: false, error: 'Data kategori di file tidak valid.' }
  }
  if (data.tags != null && !Array.isArray(data.tags)) {
    return { ok: false, error: 'Data tag di file tidak valid.' }
  }

  const hasKnownShape =
    Array.isArray(data.transactions) || isPlainObject(data.categories) || Array.isArray(data.tags)
  if (!hasKnownShape) {
    return { ok: false, error: 'File tidak berisi data transaksi, kategori, atau tag.' }
  }

  const normalized = normalizeData(data, warnings)
  const backup = {
    app: BACKUP_APP_ID,
    version: envelope.version,
    exportedAt: envelope.exportedAt,
    counts: backupCounts(normalized),
    data: normalized,
  }

  return { ok: true, backup, warnings }
}

export function applyBackup({ current, incoming }) {
  return {
    transactions: sortTransactions(incoming.transactions || []),
    categories: incoming.categories || current.categories,
    tags: incoming.tags || [],
  }
}

// Menulis langsung ke LocalStorage (bukan lewat store.js) agar modul ini bisa
// dipakai/diuji tanpa DOM. Efek sampingnya identik dengan saveTransactions,
// saveCategories, dan saveTags.
export function writeBackupToStorage(data) {
  const next = {
    [STORAGE_KEY]: JSON.stringify(data.transactions),
    [CATEGORIES_KEY]: JSON.stringify(data.categories),
    [TAGS_KEY]: JSON.stringify(data.tags),
    [SEEDED_KEY]: '1',
  }
  const previous = new Map()

  try {
    for (const key of Object.keys(next)) previous.set(key, localStorage.getItem(key))
    for (const [key, value] of Object.entries(next)) localStorage.setItem(key, value)
  } catch (error) {
    // Jangan tinggalkan restore setengah jadi: pulihkan semua kunci lama.
    for (const [key, value] of previous) {
      try {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      } catch {
        // noop
      }
    }
    throw error
  }
}
