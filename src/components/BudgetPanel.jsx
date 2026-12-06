import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { CATEGORY_ICONS } from '../lib/constants'
import { budgetByCategory } from '../lib/analytics'
import { formatCurrency, monthLabel } from '../lib/format'
import { buildSummaryText, shareText } from '../lib/share'
import { EYEBROW, PANEL } from '../lib/ui'

function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function monthInfo(month) {
  const [y, m] = String(month).split('-').map(Number)
  const days = new Date(y, m, 0).getDate()
  const now = new Date()
  const isCurrent = now.getFullYear() === y && now.getMonth() + 1 === m
  const elapsed = isCurrent ? now.getDate() : days
  return { days, elapsed }
}

function Row({ row, index, days, elapsed }) {
  const over = row.remaining < 0
  const pctShown = Math.round(row.pct * 100)
  const barPct = Math.min(row.pct, 1) * 100
  const pace = elapsed / days
  const ahead = !over && row.pct > pace + 0.1
  const barColor = over ? 'bg-stamp' : ahead ? 'bg-warn' : 'bg-credit'
  const amountTone = over ? 'text-stamp' : 'text-credit'
  const markerPct = Math.min(Math.max((elapsed / days) * 100, 1), 99)

  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.03, 0.25), duration: 0.22, ease: 'easeOut' }}
      className="border-b border-rule px-3 py-2.5 last:border-0"
    >
      <div className="flex items-start gap-2">
        <span
          className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center border"
          style={{ backgroundColor: `${row.color}14`, borderColor: `${row.color}55`, color: row.color }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
            <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[row.icon] || CATEGORY_ICONS[row.id] || CATEGORY_ICONS.lainnya} />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-xs font-semibold text-ink">{row.label}</p>
            <div className="shrink-0 text-right">
              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">{over ? 'Minus' : 'Sisa'}</p>
              <p className={`font-mono text-xs font-bold tabular-nums ${amountTone}`}>
                {formatCurrency(Math.abs(row.remaining))}
              </p>
            </div>
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <div
              className="relative h-2 flex-1 overflow-hidden border border-rule bg-sheet-2"
              title={`Terpakai ${pctShown}% · hari ke-${elapsed} dari ${days}`}
            >
              <div className={`absolute inset-y-0 left-0 transition-all duration-500 ${barColor}`} style={{ width: `${barPct}%` }} />
              <span aria-hidden="true" className="absolute inset-y-0 w-px bg-ink" style={{ left: `${markerPct}%` }} />
            </div>
            <span className="w-8 shrink-0 text-right font-mono text-[11px] font-bold tabular-nums text-ink-2">{pctShown}%</span>
          </div>

          <p className="mt-1 font-mono text-[11px] leading-snug tabular-nums text-muted">
            {formatCurrency(row.spent)} / {formatCurrency(row.budget)}
          </p>
        </div>
      </div>
    </motion.li>
  )
}

export default function BudgetPanel({ categories, transactions, onManage, onNotify }) {
  const [month, setMonth] = useState(currentMonth)

  // Tab yang dibiarkan terbuka melewati pergantian bulan harus ikut berganti.
  useEffect(() => {
    const sync = () => {
      const next = currentMonth()
      setMonth((prev) => (prev === next ? prev : next))
    }
    sync()
    const timer = setInterval(sync, 60000)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync()
    }
    window.addEventListener('focus', sync)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', sync)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const rows = useMemo(
    () => budgetByCategory(transactions, categories, month),
    [transactions, categories, month]
  )

  const { days, elapsed } = useMemo(() => monthInfo(month), [month])

  const totalBudget = rows.reduce((acc, r) => acc + r.budget, 0)
  const totalSpent = rows.reduce((acc, r) => acc + r.spent, 0)
  const totalOver = totalBudget - totalSpent < 0

  const handleShare = async () => {
    try {
      const result = await shareText(buildSummaryText({ month, transactions, rows }))
      if (result === 'shared') onNotify?.('Ringkasan berhasil dibagikan')
      else if (result === 'copied') onNotify?.('Ringkasan disalin — tempel di WhatsApp atau Telegram')
    } catch (error) {
      onNotify?.(error?.message || 'Gagal membagikan ringkasan.', 'danger')
    }
  }

  return (
    <section className={PANEL}>
      <div className="border-b border-rule bg-sheet-2 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-cover">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
            </svg>
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-ink">Anggaran</h2>
          </div>
          <span className="border border-rule bg-sheet px-1.5 py-px font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            {monthLabel(month)}
          </span>
        </div>
        <div className="mt-1.5 flex gap-1">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex cursor-pointer items-center gap-1 border border-rule bg-sheet px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2 transition hover:border-cover hover:text-cover"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path strokeLinecap="round" d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
            </svg>
            Bagikan
          </button>
          <button
            type="button"
            onClick={onManage}
            className="inline-flex cursor-pointer items-center gap-1 border border-rule bg-sheet px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink-2 transition hover:border-cover hover:text-cover"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
            </svg>
            Kelola
          </button>
        </div>
      </div>

      {rows.length ? (
        <>
          <div
            className={`flex items-center justify-between gap-2 border-b px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] ${
              totalOver ? 'border-stamp/30 bg-stamp/10 text-stamp' : 'border-credit/25 bg-credit/5 text-credit'
            }`}
          >
            <span>Total {totalOver ? 'minus' : 'surplus'}</span>
            <span className="text-xs font-bold tabular-nums">{formatCurrency(Math.abs(totalBudget - totalSpent))}</span>
          </div>

          <ul>
            {rows.map((r, i) => (
              <Row key={r.id} row={r} index={i} days={days} elapsed={elapsed} />
            ))}
          </ul>

          <p className={`${EYEBROW} border-t border-rule px-3 py-2 leading-relaxed`}>
            Batang = terpakai · garis = hari ke-{elapsed} dari {days}
          </p>
        </>
      ) : (
        <div className="grid place-items-center px-4 py-8 text-center">
          <div className="flex flex-col items-center gap-2">
            <span className="grid h-10 w-10 place-items-center border border-dashed border-rule-strong text-muted">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
              </svg>
            </span>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-2">Belum ada anggaran</p>
            <p className="max-w-[15rem] text-xs leading-relaxed text-muted">
              Atur anggaran tiap kategori lewat "Kelola" agar surplus dan minus bulan ini terlihat.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
