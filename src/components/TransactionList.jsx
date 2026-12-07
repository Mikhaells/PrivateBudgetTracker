import { useEffect, useState } from 'react'
import { CATEGORY_ICONS, TYPES, TYPE_LABELS, categoryMeta } from '../lib/constants'
import { formatCurrency, formatDate } from '../lib/format'
import { PANEL } from '../lib/ui'

const PAGE_SIZE = 25

function EmptyState() {
  return (
    <div className={`${PANEL} px-6 py-12 text-center`}>
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-dashed border-rule-strong bg-track/55 text-muted">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4"
          />
        </svg>
      </span>
      <p className="mt-3 text-sm font-bold text-ink">Belum ada transaksi yang cocok</p>
      <p className="mt-1 text-xs text-muted">Coba ubah filter di atas, atau catat transaksi baru lewat formulir.</p>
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
      className={`grid h-7 w-7 cursor-pointer place-items-center rounded-md border border-transparent text-muted transition active:scale-95 ${tone}`}
    >
      {icon}
    </button>
  )
}

function MobileCard({ t, onEdit, onDelete, categories, balance }) {
  const meta = categoryMeta(t.type, t.category, categories)
  const income = t.type === TYPES.INCOME

  return (
    <li className="flex items-start gap-3 border-b border-dashed border-rule px-3.5 py-3 transition-colors last:border-0 hover:bg-track/40">
      <span
        className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border"
        style={{ backgroundColor: `${meta.color}16`, borderColor: `${meta.color}45`, color: meta.color }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[meta.icon] || CATEGORY_ICONS[meta.id] || CATEGORY_ICONS.lainnya} />
        </svg>
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-[13px] font-semibold text-ink">{meta.label}</p>
          <p className={`shrink-0 font-mono text-[13px] font-bold tabular-nums ${income ? 'text-emerald' : 'text-madder'}`}>
            {income ? '+' : '−'}{formatCurrency(t.amount)}
          </p>
        </div>
        <p className={`mt-0.5 truncate text-xs ${t.note ? 'text-ink-2' : 'text-muted'}`}>
          {t.note || 'Tanpa catatan'}
        </p>
        {Array.isArray(t.tags) && t.tags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {t.tags.map((tag) => (
              <span key={tag} className="rounded border border-rule bg-track/60 px-1.5 py-px font-mono text-[11px] text-ink-2">
                #{tag}
              </span>
            ))}
          </div>
        )}
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[11px]">
          <p className="whitespace-nowrap font-mono text-muted">
            {formatDate(t.date)} · {income ? 'Masuk' : 'Keluar'}
          </p>
          <p className="whitespace-nowrap font-mono tabular-nums text-ink-2">
            Akumulasi <span className="font-bold text-ink">{formatCurrency(balance)}</span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-0.5">
        <ActionButton
          label={`Edit ${TYPE_LABELS[t.type]}`}
          tone="hover:border-indigo/40 hover:bg-indigo/10 hover:text-indigo"
          onClick={() => onEdit(t)}
          icon={ACTIONS.edit}
        />
        <ActionButton
          label={`Hapus ${TYPE_LABELS[t.type]}`}
          tone="hover:border-madder/40 hover:bg-madder/10 hover:text-madder"
          onClick={() => onDelete(t)}
          icon={ACTIONS.trash}
        />
      </div>
    </li>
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
    <section aria-label="Riwayat transaksi" className={`${PANEL} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-rule bg-track/50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-indigo">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h10" />
          </svg>
          <h2 className="text-sm font-bold tracking-tight text-indigo">Riwayat transaksi</h2>
          <span className="rounded-md border border-rule bg-card px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-ink-2">
            {transactions.length}
          </span>
        </div>
        <span className="hidden text-xs font-medium text-muted sm:block">Terbaru di atas · akumulasi dari baris yang tampil</span>
      </div>

      {/* Mobile: kartu */}
      <ul className="md:hidden">
        {shown.map((t) => (
          <MobileCard
            key={t.id}
            t={t}
            balance={balanceById.get(t.id) ?? 0}
            onEdit={onEdit}
            onDelete={onDelete}
            categories={categories}
          />
        ))}
      </ul>

      {/* Desktop: tabel kolom sejajar */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[12px]">
          <thead>
            <tr className="border-b border-rule bg-track/30 text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
              <th className="px-2 py-2">Tanggal</th>
              <th className="px-2 py-2">Kategori</th>
              <th className="px-2 py-2">Catatan &amp; tag</th>
              <th className="px-2 py-2 text-right">Jumlah</th>
              <th className="px-2 py-2 text-right" title="Jumlah berjalan transaksi yang tampil, dimulai dari 0">Akumulasi</th>
              <th className="px-2 py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t) => {
              const meta = categoryMeta(t.type, t.category, categories)
              const income = t.type === TYPES.INCOME
              const balance = balanceById.get(t.id) ?? 0
              return (
                <tr
                  key={t.id}
                  className="group border-b border-dashed border-rule transition-colors last:border-0 hover:bg-track/35"
                >
                  <td className="whitespace-nowrap px-2 py-2 align-top">
                    <p className="font-mono text-[11.5px] font-medium text-ink">{formatDate(t.date)}</p>
                    <p className={`text-[11px] font-medium ${income ? 'text-emerald' : 'text-muted'}`}>
                      {income ? 'Masuk' : 'Keluar'}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 align-top">
                    <span className="inline-flex items-center gap-1.5 text-ink">
                      <span
                        className="grid h-5 w-5 shrink-0 place-items-center rounded border"
                        style={{ backgroundColor: `${meta.color}16`, borderColor: `${meta.color}45`, color: meta.color }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[meta.icon] || CATEGORY_ICONS[meta.id] || CATEGORY_ICONS.lainnya} />
                        </svg>
                      </span>
                      <span className="max-w-[7rem] truncate font-semibold">{meta.label}</span>
                    </span>
                  </td>
                  <td className="max-w-[9.5rem] px-2 py-2 align-top">
                    <p className={`truncate ${t.note ? 'text-ink-2' : 'text-muted'}`}>
                      {t.note || 'Tanpa catatan'}
                    </p>
                    {Array.isArray(t.tags) && t.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {t.tags.map((tag) => (
                          <span key={tag} className="rounded border border-rule bg-track/55 px-1.5 py-px font-mono text-[10.5px] text-ink-2">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className={`whitespace-nowrap px-2 py-2 text-right align-top font-mono font-bold tabular-nums ${income ? 'text-emerald' : 'text-madder'}`}>
                    {income ? '+' : '−'}{formatCurrency(t.amount)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-right align-top font-mono text-[11.5px] font-semibold tabular-nums text-ink">
                    {formatCurrency(balance)}
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-right align-top">
                    <div className="flex justify-end gap-0.5">
                      <ActionButton
                        label={`Edit ${TYPE_LABELS[t.type]}`}
                        tone="hover:border-indigo/40 hover:bg-indigo/10 hover:text-indigo"
                        onClick={() => onEdit(t)}
                        icon={ACTIONS.edit}
                      />
                      <ActionButton
                        label={`Hapus ${TYPE_LABELS[t.type]}`}
                        tone="hover:border-madder/40 hover:bg-madder/10 hover:text-madder"
                        onClick={() => onDelete(t)}
                        icon={ACTIONS.trash}
                      />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
          className="w-full cursor-pointer border-t border-rule bg-track/55 py-2.5 text-xs font-bold text-indigo transition hover:bg-track"
        >
          Muat {Math.min(PAGE_SIZE, remaining)} transaksi lagi · sisa {remaining}
        </button>
      )}
    </section>
  )
}
