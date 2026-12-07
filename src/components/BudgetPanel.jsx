import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { CATEGORY_ICONS } from '../lib/constants'
import { budgetByCategory } from '../lib/analytics'
import { formatCurrency, monthLabel } from '../lib/format'
import { buildSummaryText, shareText } from '../lib/share'
import { PANEL } from '../lib/ui'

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
  const barColor = over ? 'bg-madder' : ahead ? 'bg-ochre' : 'bg-emerald'
  const amountTone = over ? 'text-madder' : 'text-emerald'
  const statusLabel = over ? 'Melebihi' : ahead ? 'Pantau' : 'Aman'
  const statusHint = over
    ? 'Pengeluaran sudah melewati anggaran bulan ini'
    : ahead
      ? 'Terpakai lebih cepat dari jalannya bulan'
      : 'Masih sejalan dengan jalannya bulan'
  const statusTone = over
    ? 'border-madder/35 bg-madder/10 text-madder'
    : ahead
      ? 'border-ochre/40 bg-ochre/12 text-ochre-ink'
      : 'border-emerald/35 bg-emerald/10 text-emerald'
  const markerPct = Math.min(Math.max((elapsed / days) * 100, 2), 98)

  return (
    <motion.li
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.2), duration: 0.2, ease: 'easeOut' }}
      className="border-b border-dashed border-rule px-4 py-3 last:border-0"
    >
      <div className="flex items-start gap-2.5">
        <span
          className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border"
          style={{ backgroundColor: `${row.color}16`, borderColor: `${row.color}45`, color: row.color }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[row.icon] || CATEGORY_ICONS[row.id] || CATEGORY_ICONS.lainnya} />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[13px] font-semibold text-ink">{row.label}</p>
            <span title={statusHint} className={`shrink-0 rounded border px-1.5 py-px text-[11px] font-bold ${statusTone}`}>
              {statusLabel}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <div
              className="relative h-2 flex-1 overflow-hidden rounded-full bg-track"
              title={`Terpakai ${pctShown}% · hari ke-${elapsed} dari ${days}`}
            >
              <div
                className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ease-out ${barColor}`}
                style={{ width: `${barPct}%` }}
              />
              <span aria-hidden="true" className="absolute inset-y-0 w-0.5 bg-indigo/80" style={{ left: `${markerPct}%` }} />
            </div>
            <span className="w-9 shrink-0 text-right font-mono text-[11px] font-bold tabular-nums text-ink-2">
              {pctShown}%
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px]">
            <span className="whitespace-nowrap font-mono tabular-nums text-muted">
              {formatCurrency(row.spent)} / {formatCurrency(row.budget)}
            </span>
            <span className={`whitespace-nowrap font-mono font-bold tabular-nums ${amountTone}`}>
              {over ? '−' : 'Sisa '}
              {formatCurrency(Math.abs(row.remaining))}
            </span>
          </div>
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
  const overCount = rows.filter((r) => r.remaining < 0).length
  const totalTone = totalOver
    ? 'border-madder/25 bg-madder/10 text-madder'
    : overCount
      ? 'border-ochre/30 bg-ochre/12 text-ochre-ink'
      : 'border-emerald/25 bg-emerald/10 text-emerald'
  const totalText = totalOver
    ? 'Total melebihi anggaran'
    : overCount
      ? `Sisa total · ${overCount} kategori melebihi`
      : 'Total sisa anggaran'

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
    <section aria-label="Anggaran bulan ini" className={`${PANEL} overflow-hidden`}>
      <div className="border-b border-dashed border-rule bg-track/50 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-indigo">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
            </svg>
            <h2 className="text-sm font-bold tracking-tight text-indigo">Anggaran</h2>
          </div>
          <span className="rounded-md border border-rule bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-2">
            {monthLabel(month)}
          </span>
        </div>
        <div className="mt-2.5 flex gap-1.5">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-rule bg-card px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition hover:border-indigo/45 hover:text-indigo"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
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
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-rule bg-card px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition hover:border-indigo/45 hover:text-indigo"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
            </svg>
            Kelola
          </button>
        </div>
      </div>

      {rows.length ? (
        <>
          <div
            className={`flex items-center justify-between gap-2 border-b px-4 py-2.5 text-xs font-semibold ${totalTone}`}
          >
            <span>{totalText}</span>
            <span className="font-mono text-xs font-bold tabular-nums">{formatCurrency(Math.abs(totalBudget - totalSpent))}</span>
          </div>

          {totalBudget > 0 && (
            <div className="border-b border-dashed border-rule px-4 py-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-muted">
                <span>Porsi alokasi bulan ini</span>
                <span className="font-mono tabular-nums text-ink-2">{rows.length} kategori</span>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-track p-0.5 gap-0.5">
                {rows.map((r) => {
                  const share = Math.max((r.budget / totalBudget) * 100, 3)
                  return (
                    <div
                      key={r.id}
                      className="h-full rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${share}%`, backgroundColor: r.color }}
                      title={`${r.label}: ${formatCurrency(r.budget)}`}
                    />
                  )
                })}
              </div>
            </div>
          )}

          <ul>
            {rows.map((r, i) => (
              <Row key={r.id} row={r} index={i} days={days} elapsed={elapsed} />
            ))}
          </ul>

          <p className="border-t border-rule bg-track/35 px-4 py-2.5 text-[11px] leading-relaxed text-muted">
            Garis vertikal = hari ke-{elapsed} dari {days}. <strong className="font-semibold text-ink-2">Pantau</strong> berarti anggaran terpakai lebih cepat dari jalannya bulan.
          </p>
        </>
      ) : (
        <div className="grid place-items-center px-5 py-9 text-center">
          <div className="flex flex-col items-center gap-2.5">
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-dashed border-rule-strong bg-track/55 text-muted">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
              </svg>
            </span>
            <p className="text-sm font-bold text-ink">Belum ada anggaran</p>
            <p className="max-w-[16rem] text-xs leading-relaxed text-muted">
              Atur anggaran tiap kategori lewat &ldquo;Kelola&rdquo; agar porsi belanja dan batas bulan ini terlihat.
            </p>
            <button
              type="button"
              onClick={onManage}
              className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo/30 bg-indigo/5 px-3 py-1.5 text-xs font-bold text-indigo transition hover:bg-indigo hover:text-card"
            >
              Atur anggaran
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
