import { CHART_COLORS, DEFAULT_CATEGORIES, TYPES, categoryMeta } from './constants.js'
import { monthKey, monthLabel } from './format.js'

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
