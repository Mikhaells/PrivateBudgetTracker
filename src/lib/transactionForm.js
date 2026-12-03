import { DEFAULT_CATEGORIES, TYPES } from './constants.js'
import { formatAmountInput, todayISO } from './format.js'

export function categoryList(categories, type) {
  const list = categories?.[type]
  return Array.isArray(list) ? list : DEFAULT_CATEGORIES[type] || []
}

export function pickCategory(list, current) {
  return list.some((category) => category.id === current) ? current : list[0]?.id || ''
}

export function toForm(initial, categories) {
  const type = initial?.type || TYPES.EXPENSE
  const list = categoryList(categories, type)
  const base = {
    type: TYPES.EXPENSE,
    amount: '',
    category: list[0]?.id || '',
    date: todayISO(),
    note: '',
    tags: [],
  }
  return initial
    ? { ...base, ...initial, amount: formatAmountInput(String(initial.amount ?? '')) }
    : base
}
