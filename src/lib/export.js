import { TYPE_LABELS, categoryMeta } from './constants.js'
import { formatCurrency, formatDate, todayISO } from './format.js'

function categoryLabel(type, id, categories) {
  return categoryMeta(type, id, categories).label || '-'
}

function rowsFrom(transactions, categories) {
  return transactions
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((t) => ({
      Tanggal: formatDate(t.date),
      Tipe: TYPE_LABELS[t.type] || t.type,
      Kategori: categoryLabel(t.type, t.category, categories),
      Catatan: t.note || '-',
      Tag: (Array.isArray(t.tags) ? t.tags : []).join(', ') || '-',
      Jumlah: t.amount,
    }))
}

export function toCSV(value) {
  let str = String(value ?? '')
  // Cegah sel yang diawali karakter formula dieksekusi Excel/Sheets.
  if (/^[=+\-@\t\r\n]/.test(str)) str = `'${str}`
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
}

export function exportCSV(transactions, categories, filename = 'transaksi') {
  const rows = rowsFrom(transactions, categories)
  const header = ['Tanggal', 'Tipe', 'Kategori', 'Catatan', 'Tag', 'Jumlah']
  const lines = [
    header.join(','),
    ...rows.map((r) => [r.Tanggal, r.Tipe, r.Kategori, r.Catatan, r.Tag, r.Jumlah].map(toCSV).join(',')),
  ]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}-${todayISO()}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function fitText(doc, text, maxWidth) {
  const str = String(text).replace(/\s+/g, ' ').trim()
  if (doc.getTextWidth(str) <= maxWidth) return str
  // Potong dulu ke perkiraan panjang agar tidak mengukur ulang ratusan kali.
  let out = str.slice(0, Math.ceil((str.length * maxWidth) / doc.getTextWidth(str)) + 1)
  while (out.length > 1 && doc.getTextWidth(`${out}…`) > maxWidth) out = out.slice(0, -1)
  return `${out}…`
}

export async function exportPDF(transactions, summary, categories, filename = 'laporan-keuangan') {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 14
  const contentWidth = pageWidth - margin * 2

  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text('Laporan Keuangan Pribadi', margin, 20)

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(120, 113, 108)
  doc.text(`Dibuat: ${new Date().toLocaleString('id-ID')}  |  ${transactions.length} transaksi`, margin, 27)

  doc.setTextColor(0)
  doc.setFillColor(5, 150, 105)
  doc.roundedRect(margin, 34, (contentWidth - 8) / 2, 16, 2, 2, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(255)
  doc.text(`Pemasukan: ${formatCurrency(summary.income)}`, margin + 4, 45)
  doc.setFillColor(220, 38, 38)
  doc.roundedRect(margin + (contentWidth + 8) / 2, 34, (contentWidth - 8) / 2, 16, 2, 2, 'F')
  doc.text(`Pengeluaran: ${formatCurrency(summary.expense)}`, margin + (contentWidth + 8) / 2 + 4, 45)

  doc.setFillColor(31, 41, 55)
  doc.roundedRect(margin, 54, contentWidth, 16, 2, 2, 'F')
  doc.setTextColor(255)
  doc.text(`Saldo: ${formatCurrency(summary.income - summary.expense)}`, margin + 4, 65)
  doc.setTextColor(0)

  // Header tabel
  const headers = ['Tanggal', 'Tipe', 'Kategori', 'Catatan', 'Tag', 'Jumlah']
  const widths = [24, 22, 36, 52, 24, contentWidth - 24 - 22 - 36 - 52 - 24]
  const rows = rowsFrom(transactions, categories)

  const drawHeader = (y) => {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setFillColor(244, 239, 229)
    doc.rect(margin, y, contentWidth, headerHeight, 'F')
    let x = margin
    headers.forEach((h, i) => {
      doc.setTextColor(31, 41, 55)
      doc.text(h, x + 2, y + 6)
      x += widths[i]
    })
  }

  const rowHeight = 9
  const headerHeight = 9
  const gapAfterHeader = 4
  const newPageTop = 20
  let top = 78 + headerHeight + gapAfterHeader
  drawHeader(78)
  doc.setFont('helvetica', 'normal')

  rows.forEach((r, idx) => {
    if (top > pageHeight - 20) {
      doc.addPage()
      drawHeader(newPageTop)
      doc.setFont('helvetica', 'normal')
      top = newPageTop + headerHeight + gapAfterHeader
    }
    if (idx % 2 === 1) {
      doc.setFillColor(250, 247, 240)
      doc.rect(margin, top, contentWidth, rowHeight, 'F')
    }
    const values = [r.Tanggal, r.Tipe, r.Kategori, r.Catatan, r.Tag, formatCurrency(r.Jumlah)]
    let x = margin
    values.forEach((v, i) => {
      doc.setTextColor(17, 24, 39)
      doc.setFontSize(8.5)
      const text = fitText(doc, v, widths[i] - 4)
      if (i === headers.length - 1) doc.text(text, x + widths[i] - 2, top + 6, { align: 'right' })
      else doc.text(text, x + 2, top + 6)
      x += widths[i]
    })
    top += rowHeight
  })

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(120, 113, 108)
    doc.text(`Halaman ${page} dari ${pageCount}`, pageWidth / 2, pageHeight - 8, { align: 'center' })
  }

  doc.save(`${filename}-${todayISO()}.pdf`)
}
