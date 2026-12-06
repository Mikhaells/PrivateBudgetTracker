import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { CATEGORY_ICONS, TYPES, TYPE_LABELS, categoryMeta } from '../lib/constants'
import { formatCurrency, formatDate } from '../lib/format'
import { EYEBROW, PANEL } from '../lib/ui'

const PAGE_SIZE = 25

const rowEntrance = (i) => ({
  initial: { opacity: 0, y: 5 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.1 },
  transition: { delay: Math.min(i * 0.015, 0.2), duration: 0.2, ease: 'easeOut' },
})

function EmptyState() {
  return (
    <div className={`${PANEL} px-6 py-12 text-center`}>
      <span className="mx-auto grid h-12 w-12 place-items-center border border-dashed border-rule-strong bg-sheet-2 text-muted">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4"
          />
        </svg>
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-2">Belum ada transaksi yang cocok</p>
      <p className="mt-1 text-xs text-muted">Coba ubah filter, atau catat transaksi baru lewat slip di samping.</p>
    </div>
  )
}

const ACTIONS = {
  edit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7m-1.4-9.4a2 2 0 1 1 2.8 2.8L11 17l-4 1 1-4 9.6-9.4z" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  ),
}

function ActionButton({ label, tone, onClick, icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid h-8 w-8 cursor-pointer place-items-center border border-transparent text-muted transition active:scale-95 ${tone}`}
    >
      {icon}
    </button>
  )
}

function PostedStamp() {
  return (
    <span
      aria-hidden="true"
      className="mt-1 inline-block border border-stamp/70 px-1 py-px font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-stamp [animation:stamp-in_0.4s_cubic-bezier(0.16,1,0.3,1)_both] [transform:rotate(-4deg)]"
    >
      Tercatat
    </span>
  )
}

function MobileCard({ t, onEdit, onDelete, categories, index, balance }) {
  const meta = categoryMeta(t.type, t.category, categories)
  const income = t.type === TYPES.INCOME

  return (
    <motion.li
      {...rowEntrance(index)}
      className="flex items-start gap-2.5 border-b border-rule px-3 py-2.5 transition-colors last:border-0 hover:bg-sheet-2/60"
    >
      <span
        className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center border"
        style={{ backgroundColor: `${meta.color}14`, borderColor: `${meta.color}55`, color: meta.color }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[meta.icon] || CATEGORY_ICONS[meta.id] || CATEGORY_ICONS.lainnya} />
        </svg>
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-[13px] font-semibold text-ink">{meta.label}</p>
          <p className={`shrink-0 font-mono text-[13px] font-bold tabular-nums ${income ? 'text-credit' : 'text-stamp'}`}>
            {income ? '+' : '−'}{formatCurrency(t.amount)}
          </p>
        </div>
        <p className={`mt-0.5 truncate text-xs ${t.note ? 'text-ink-2' : 'text-muted'}`}>
          {t.note || 'Tanpa catatan'}
        </p>
        {Array.isArray(t.tags) && t.tags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {t.tags.map((tag) => (
              <span key={tag} className="border border-rule bg-sheet-2 px-1 py-px font-mono text-[11px] text-ink-2">
                #{tag}
              </span>
            ))}
          </div>
        )}
        <div className="mt-1 flex items-end justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
            {formatDate(t.date)} · {income ? 'Masuk' : 'Keluar'}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-ink-2">
            saldo <span className="font-bold">{formatCurrency(balance)}</span>
          </p>
        </div>
        {index === 0 && <PostedStamp />}
      </div>

      <div className="flex shrink-0 flex-col gap-0.5">
        <ActionButton
          label={`Edit ${TYPE_LABELS[t.type]}`}
          tone="hover:border-cover hover:bg-cover/10 hover:text-cover"
          onClick={() => onEdit(t)}
          icon={ACTIONS.edit}
        />
        <ActionButton
          label={`Hapus ${TYPE_LABELS[t.type]}`}
          tone="hover:border-stamp hover:bg-stamp/10 hover:text-stamp"
          onClick={() => onDelete(t)}
          icon={ACTIONS.trash}
        />
      </div>
    </motion.li>
  )
}

export default function TransactionList({ transactions, onEdit, onDelete, categories, filterKey }) {
  const [visible, setVisible] = useState(PAGE_SIZE)

  // Reset ke 25 saat filter berubah; edit/hapus tetap mempertahankan posisi.
  useEffect(() => {
    setVisible(PAGE_SIZE)
  }, [filterKey])

  if (!transactions.length) return <EmptyState />

  const sorted = [...transactions].sort(
    (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0))
  )

  // Saldo berjalan dihitung kronologis atas baris yang sedang tampil.
  const balanceById = new Map()
  let running = 0
  for (const t of [...sorted].reverse()) {
    running += t.type === TYPES.INCOME ? Number(t.amount) || 0 : -(Number(t.amount) || 0)
    balanceById.set(t.id, running)
  }

  const shown = sorted.slice(0, visible)
  const remaining = sorted.length - shown.length

  return (
    <section className={`${PANEL} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-sheet-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-cover">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 4h14v16H5zM9 4v16M12 9h4M12 13h4" />
          </svg>
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-ink">Buku besar</h2>
          <span className="border border-rule bg-sheet px-1.5 py-px font-mono text-[11px] tabular-nums text-muted">
            {transactions.length}
          </span>
        </div>
        <span className={`${EYEBROW} hidden sm:block`}>Saldo berjalan dihitung dari baris tersaring</span>
      </div>

      {/* Mobile: kartu */}
      <ul className="md:hidden">
        {shown.map((t, i) => (
          <MobileCard
            key={t.id}
            t={t}
            index={i}
            balance={balanceById.get(t.id) ?? 0}
            onEdit={onEdit}
            onDelete={onDelete}
            categories={categories}
          />
        ))}
      </ul>

      {/* Desktop: tabel ledger */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-rule font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              <th className="px-3 py-2 font-normal">Tanggal</th>
              <th className="px-3 py-2 font-normal">Kategori</th>
              <th className="px-3 py-2 font-normal">Catatan &amp; Tag</th>
              <th className="px-3 py-2 text-right font-normal">Jumlah</th>
              <th className="border-l border-rule px-3 py-2 text-right font-normal">Saldo</th>
              <th className="px-3 py-2 text-right font-normal">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t, i) => {
              const meta = categoryMeta(t.type, t.category, categories)
              const income = t.type === TYPES.INCOME
              const balance = balanceById.get(t.id) ?? 0
              return (
                <motion.tr
                  key={t.id}
                  {...rowEntrance(i)}
                  className="group border-b border-rule transition-colors last:border-0 hover:bg-sheet-2/70"
                >
                  <td className="whitespace-nowrap px-3 py-2 align-top">
                    <p className="font-mono text-xs text-ink-2">{formatDate(t.date)}</p>
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
                      {income ? 'Masuk' : 'Keluar'}
                    </p>
                    {i === 0 && <PostedStamp />}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 align-top">
                    <span className="inline-flex items-center gap-1.5 text-ink">
                      <span
                        className="grid h-5 w-5 place-items-center border"
                        style={{ backgroundColor: `${meta.color}14`, borderColor: `${meta.color}55`, color: meta.color }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[meta.icon] || CATEGORY_ICONS[meta.id] || CATEGORY_ICONS.lainnya} />
                        </svg>
                      </span>
                      <span className="max-w-[10rem] truncate font-medium">{meta.label}</span>
                    </span>
                  </td>
                  <td className="max-w-xs px-3 py-2 align-top">
                    <p className={`truncate ${t.note ? 'text-ink-2' : 'text-muted'}`}>
                      {t.note || 'Tanpa catatan'}
                    </p>
                    {Array.isArray(t.tags) && t.tags.length > 0 && (
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {t.tags.map((tag) => (
                          <span key={tag} className="border border-rule bg-sheet-2 px-1 py-px font-mono text-[11px] text-ink-2">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className={`whitespace-nowrap px-3 py-2 text-right align-top font-mono font-bold tabular-nums ${income ? 'text-credit' : 'text-stamp'}`}>
                    {income ? '+' : '−'}{formatCurrency(t.amount)}
                  </td>
                  <td className="whitespace-nowrap border-l border-rule px-3 py-2 text-right align-top">
                    <span className="relative inline-flex items-center justify-end gap-1.5 font-mono text-xs tabular-nums text-ink">
                      <span aria-hidden="true" className="h-1 w-1 bg-rule-strong" />
                      {formatCurrency(balance)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right align-top">
                    <div className="flex justify-end gap-0.5">
                      <ActionButton
                        label={`Edit ${TYPE_LABELS[t.type]}`}
                        tone="hover:border-cover hover:bg-cover/10 hover:text-cover"
                        onClick={() => onEdit(t)}
                        icon={ACTIONS.edit}
                      />
                      <ActionButton
                        label={`Hapus ${TYPE_LABELS[t.type]}`}
                        tone="hover:border-stamp hover:bg-stamp/10 hover:text-stamp"
                        onClick={() => onDelete(t)}
                        icon={ACTIONS.trash}
                      />
                    </div>
                  </td>
                </motion.tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
          className="w-full cursor-pointer border-t border-rule bg-sheet-2 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-cover transition hover:bg-sheet"
        >
          Muat {Math.min(PAGE_SIZE, remaining)} transaksi lagi · sisa {remaining}
        </button>
      )}
    </section>
  )
}
