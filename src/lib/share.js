import { summarize } from './analytics.js'
import { formatCurrency, monthLabel } from './format.js'

// Ringkasan bulanan untuk dibagikan manual ke WhatsApp/Telegram.
export function buildSummaryText({ month, transactions, rows }) {
  const monthly = (transactions || []).filter((t) => String(t.date || '').startsWith(month))
  const { income, expense } = summarize(monthly)
  const lines = [
    `📊 Ringkasan ${monthLabel(month)}`,
    '',
    `Pengeluaran: ${formatCurrency(expense)}`,
    `Pemasukan: ${formatCurrency(income)}`,
    `Saldo: ${formatCurrency(income - expense)}`,
    '',
  ]

  if (rows?.length) {
    lines.push('Sisa anggaran kategori:')
    for (const row of rows) {
      const pct = Math.round((Number(row.pct) || 0) * 100)
      const remaining = Number(row.remaining) || 0
      const status = remaining < 0
        ? `lebih ${formatCurrency(Math.abs(remaining))}`
        : `sisa ${formatCurrency(remaining)}`
      const mark = pct >= 100 ? ' 🔴' : pct >= 80 ? ' ⚠️' : ''
      lines.push(
        `• ${row.label}: terpakai ${formatCurrency(row.spent)} dari ${formatCurrency(row.budget)} — ${status} (${pct}%)${mark}`
      )
    }
  } else {
    lines.push('Belum ada anggaran kategori untuk bulan ini.')
  }

  return lines.join('\n')
}

// Pakai share sheet bawaan (WhatsApp/Telegram ada di sana di mobile).
// Jika tidak tersedia, salin teks agar bisa ditempel manual.
export async function shareText(text) {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'Ringkasan Budget Tracker', text })
      return 'shared'
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled'
    }
  }

  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    throw new Error('Browser ini tidak mendukung fitur berbagi atau clipboard.')
  }
  await navigator.clipboard.writeText(text)
  return 'copied'
}
