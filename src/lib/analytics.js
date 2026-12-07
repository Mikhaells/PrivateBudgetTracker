import { CHART_COLORS, DEFAULT_CATEGORIES, TYPES, categoryMeta } from './constants.js'
import { formatDate, monthKey, monthLabel, presetRange } from './format.js'

// Filter aktif dipakai ringkasan, grafik, daftar, CSV, dan PDF.
export function filterTransactions(transactions, filters) {
  const q = filters.search.trim().toLowerCase()
  return transactions.filter((t) => {
    if (filters.type !== 'all' && t.type !== filters.type) return false
    if (filters.category !== 'all') {
      const value = String(filters.category)
      const sep = value.indexOf(':')
      if (sep < 0) {
        if (t.category !== value) return false
      } else {
        const type = value.slice(0, sep)
        const id = value.slice(sep + 1)
        if (t.type !== type || t.category !== id) return false
      }
    }
    if (filters.from && t.date < filters.from) return false
    if (filters.to && t.date > filters.to) return false
    if (q) {
      const hay = `${t.note || ''} ${(t.tags || []).join(' ')}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

// Nama periode yang sedang dirangkum, agar angka ringkasan tidak dibaca sebagai "bulan ini" bila bukan.
export function periodLabel(filters) {
  const { preset, from, to } = filters
  const narrowed = filters.type !== 'all' || filters.category !== 'all' || filters.search.trim()
  const range = presetRange(preset)
  const matchesPreset = preset !== 'all' && from === range.from && to === range.to
  let base
  if (matchesPreset && preset === '7d') base = '7 hari terakhir'
  else if (matchesPreset && preset === '30d') base = '30 hari terakhir'
  else if (matchesPreset && preset === 'bulan') base = monthLabel(from.slice(0, 7))
  else if (!from && !to) base = 'Semua waktu'
  else if (from && to) base = `${formatDate(from)} – ${formatDate(to)}`
  else base = from ? `Sejak ${formatDate(from)}` : `Sampai ${formatDate(to)}`
  return narrowed ? `${base} · terfilter` : base
}

export function summarize(transactions) {
  return transactions.reduce(
    (acc, t) => {
      if (t.type === TYPES.INCOME) acc.income += Number(t.amount) || 0
      else acc.expense += Number(t.amount) || 0
      return acc
    },
    { income: 0, expense: 0 }
  )
}

export function expenseByCategory(transactions, categories) {
  const expenseList = transactions.filter((t) => t.type === TYPES.EXPENSE)
  const map = new Map()
  for (const t of expenseList) {
    map.set(t.category, (map.get(t.category) || 0) + (Number(t.amount) || 0))
  }
  return [...map.entries()]
    .map(([id, value], idx) => {
      const meta = categoryMeta(TYPES.EXPENSE, id, categories, CHART_COLORS[idx % CHART_COLORS.length])
      return { id, label: meta.label, value, color: meta.color }
    })
    .sort((a, b) => b.value - a.value)
}

// Status anggaran per kategori pengeluaran untuk bulan tertentu (format "YYYY-MM").
export function budgetByCategory(transactions, categories, month) {
  const catDefs = categories?.expense || DEFAULT_CATEGORIES.expense
  return catDefs
    .filter((c) => Number(c.budget) > 0)
    .map((c) => {
      const budget = Number(c.budget) || 0
      const spent = transactions.reduce((acc, t) => {
        if (t.type !== TYPES.EXPENSE || t.category !== c.id) return acc
        if (month && !String(t.date).startsWith(month)) return acc
        return acc + (Number(t.amount) || 0)
      }, 0)
      const remaining = budget - spent
      return {
        ...c,
        budget,
        spent,
        remaining,
        pct: budget > 0 ? spent / budget : 0,
      }
    })
    .sort((a, b) => b.spent - a.spent)
}

// Bar: pemasukan vs pengeluaran per bulan (dari seluruh data atau rentang filter).
export function monthlyComparison(transactions) {
  const buckets = new Map()
  for (const t of transactions) {
    const key = monthKey(t.date)
    if (!key) continue
    if (!buckets.has(key)) buckets.set(key, { income: 0, expense: 0 })
    const b = buckets.get(key)
    if (t.type === TYPES.INCOME) b.income += Number(t.amount) || 0
    else b.expense += Number(t.amount) || 0
  }
  const keys = [...buckets.keys()].sort()
  return {
    labels: keys.map(monthLabel),
    income: keys.map((k) => buckets.get(k).income),
    expense: keys.map((k) => buckets.get(k).expense),
  }
}

export function allTags(transactions) {
  const set = new Set()
  for (const t of transactions) for (const tag of t.tags || []) set.add(tag)
  return [...set].sort()
}
