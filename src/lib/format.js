export function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0)
}

export const MAX_AMOUNT_DIGITS = 12

export const onlyDigits = (s) => s.replace(/\D/g, '')

function groupDigits(digits) {
  return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''
}

export function formatAmountInput(s) {
  const digits = onlyDigits(String(s ?? '')).replace(/^0+(?=\d)/, '').slice(0, MAX_AMOUNT_DIGITS)
  return groupDigits(digits)
}

// Untuk nilai yang sudah tersimpan: jangan potong diam-diam, agar transaksi
// lama di atas batas tetap terlihat utuh dan bisa diedit dengan sadar.
export function formatStoredAmount(value) {
  const digits = onlyDigits(String(value ?? '')).replace(/^0+(?=\d)/, '')
  return groupDigits(digits)
}

export function hasTooManyAmountDigits(value) {
  const digits = onlyDigits(String(value ?? '')).replace(/^0+(?=\d)/, '')
  return digits.length > MAX_AMOUNT_DIGITS
}

export function amountFromInput(s) {
  const digits = onlyDigits(String(s ?? '')).replace(/^0+(?=\d)/, '')
  if (!digits) return 0
  // shortcut: batasi 12 digit agar Number tetap presisi integer dan aman dipakai.
  if (digits.length > MAX_AMOUNT_DIGITS) return NaN
  const n = Number(digits)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function slugify(s) {
  const base = s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || null
}

export function formatNumber(value) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(value || 0)
}

export function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function formatDate(dateStr) {
  if (!isValidISODate(dateStr)) return '-'
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function startOfMonthISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export function endOfMonthISO() {
  const d = new Date()
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(last).padStart(2, '0')}`
}

export function daysAgoISO(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Rentang preset punya batas atas agar transaksi bertanggal masa depan tidak ikut.
export function presetRange(preset) {
  if (preset === '7d') return { from: daysAgoISO(6), to: todayISO() }
  if (preset === '30d') return { from: daysAgoISO(29), to: todayISO() }
  if (preset === 'bulan') return { from: startOfMonthISO(), to: endOfMonthISO() }
  return { from: '', to: '' }
}

export function monthKey(dateStr) {
  return isValidISODate(dateStr) ? dateStr.slice(0, 7) : ''
}

export function monthLabel(key) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(key || ''))
  if (!match) return String(key || '-')
  const [y, m] = [Number(match[1]), Number(match[2])]
  if (m < 1 || m > 12) return String(key)
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(new Date(y, m - 1, 1))
}
