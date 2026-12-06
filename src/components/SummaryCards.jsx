import { formatCurrency, formatNumber } from '../lib/format'

function Figure({ label, value, note, tone, inverted, last }) {
  const valueTone = inverted ? 'text-paper' : tone === 'credit' ? 'text-credit' : 'text-stamp'
  return (
    <div className={`px-5 py-4 ${last ? '' : inverted ? 'border-b border-paper/25' : 'border-b border-rule'} sm:border-b-0`}>
      <p className={`font-mono text-[11px] uppercase tracking-[0.16em] ${inverted ? 'text-paper/90' : 'text-muted'}`}>
        {label}
      </p>
      <p className={`mt-1.5 font-mono text-xl font-bold leading-none ${valueTone}`}>{value}</p>
      <p className={`mt-2 text-xs leading-snug ${inverted ? 'text-paper/90' : 'text-muted'}`}>{note}</p>
    </div>
  )
}

export default function SummaryCards({ income, expense, balance, count }) {
  const negative = balance < 0

  return (
    <section
      aria-label="Ringkasan saldo tersaring"
      className={`relative overflow-hidden border ${
        negative ? 'border-stamp-2 bg-stamp text-paper' : 'border-rule bg-sheet'
      }`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div
          className={`relative px-5 py-4 ${
            negative ? 'border-b border-paper/25 sm:border-b-0 sm:border-r' : 'border-b border-rule sm:border-b-0 sm:border-r'
          }`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <p className={`font-mono text-[11px] uppercase tracking-[0.16em] ${negative ? 'text-paper/90' : 'text-muted'}`}>
              Saldo bersih
            </p>
            <span className={`font-mono text-[11px] ${negative ? 'text-paper/90' : 'text-muted'}`}>
              {formatNumber(count)} catatan
            </span>
          </div>
          <p
            className={`mt-2 font-mono text-[clamp(1.9rem,3.2vw,2.65rem)] font-bold leading-none tracking-tight ${
              negative ? 'text-paper' : 'text-ink'
            }`}
          >
            {formatCurrency(balance)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className={`inline-flex items-center border px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] ${
                negative
                  ? 'border-paper/45 text-paper'
                  : 'border-credit/40 bg-credit/5 text-credit'
              }`}
            >
              {negative ? 'Defisit' : 'Surplus'}
            </span>
            <span className={`text-xs ${negative ? 'text-paper/90' : 'text-muted'}`}>
              Pemasukan dikurangi pengeluaran
            </span>
          </div>

          {negative && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-4 border-2 border-paper/45 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-paper/90 [animation:stamp-in_0.4s_cubic-bezier(0.16,1,0.3,1)_both] [transform:rotate(-8deg)]"
            >
              Minus
            </span>
          )}
        </div>

        <Figure
          label="Masuk"
          value={formatCurrency(income)}
          note="Seluruh pemasukan pada filter aktif"
          tone="credit"
          inverted={negative}
        />
        <Figure
          label="Keluar"
          value={formatCurrency(expense)}
          note="Seluruh pengeluaran pada filter aktif"
          tone="stamp"
          inverted={negative}
          last
        />
      </div>
    </section>
  )
}
