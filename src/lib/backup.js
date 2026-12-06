import {
  CATEGORIES_KEY,
  LIMITS,
  SEEDED_KEY,
  STORAGE_KEY,
  TAGS_KEY,
  TYPES,
} from './constants.js'

export const BACKUP_APP_ID = 'private-budget-tracker'
export const BACKUP_VERSION = 1

const FALLBACK_COLOR = '#78716c'

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function toText(value, max = 200) {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  const text = String(value).trim()
  return text.length > max ? text.slice(0, max) : text
}

function toColor(value) {
  const color = toText(value, 20)
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : FALLBACK_COLOR
}

// Menerima angka maupun string ("850000" / "850.000") karena file backup
// sering diedit manual di spreadsheet sebelum dipulihkan.
function toAmount(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0
  }
  if (typeof value !== 'string') return 0
  const cleaned = value.trim()
  if (!cleaned || cleaned.startsWith('-')) return 0
  const digits = cleaned.replace(/[^\d]/g, '')
  if (!digits) return 0
  const amount = Number(digits)
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

function toDate(value) {
  if (typeof value !== 'string') return null
  const text = value.trim().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null
  const [year, month, day] = text.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (Number.isNaN(date.getTime())) return null
  // Menolak tanggal mustahil seperti 2026-02-31 (tanpa terpengaruh timezone).
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null
  }
  return text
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

function newId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function normalizeTransaction(raw, stats) {
  if (!isPlainObject(raw)) return null
  const type = raw.type === TYPES.INCOME ? TYPES.INCOME : raw.type === TYPES.EXPENSE ? TYPES.EXPENSE : null
  if (!type) return null
  const amount = toAmount(raw.amount)
  if (!amount) return null
  const date = toDate(raw.date)
  if (!date) return null

  if (typeof raw.note === 'string' && raw.note.trim().length > LIMITS.note) stats.notes += 1
  const createdAt = Number(raw.createdAt)
  return {
    id: toText(raw.id, LIMITS.id) || newId(),
    type,
    amount,
    category: toText(raw.category, LIMITS.id) || 'lainnya',
    date,
    note: toText(raw.note, LIMITS.note),
    tags: toTags(raw.tags, () => {
      stats.tags += 1
    }),
    createdAt: Number.isFinite(createdAt) && createdAt > 0 ? createdAt : new Date(`${date}T00:00:00`).getTime(),
  }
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
      if (!isPlainObject(item)) {
        invalid += 1
        continue
      }
      const id = toText(item.id, LIMITS.id)
      if (!id || seen.has(id)) {
        invalid += 1
        continue
      }
      seen.add(id)
      if (typeof item.label === 'string' && item.label.trim().length > LIMITS.label) stats.labels += 1
      const category = {
        id,
        type,
        label: toText(item.label, LIMITS.label) || id,
        color: toColor(item.color),
      }
      const icon = toText(item.icon, 40)
      if (icon) category.icon = icon
      if (type === TYPES.EXPENSE) {
        const budget = toAmount(item.budget)
        category.budget = budget
      }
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
  const stats = { notes: 0, tags: 0, labels: 0 }
  let invalid = 0
  let duplicates = 0

  for (const raw of rawTransactions) {
    const transaction = normalizeTransaction(raw, stats)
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
