import { formatCurrency, formatNumber } from '../lib/format'

function Figure({ label, value, note, tone, inverted, last }) {
  const valueTone = inverted ? 'text-card' : tone === 'emerald' ? 'text-emerald' : 'text-madder'
  return (
    <div
      className={`px-4 py-3 sm:px-5 sm:py-3.5 ${
        last ? '' : inverted ? 'border-r border-card/20 sm:border-r' : 'border-r border-rule sm:border-r'
      }`}
    >
      <p className={`text-xs font-semibold ${inverted ? 'text-card/85' : 'text-muted'}`}>{label}</p>
      <p className={`mt-1 font-mono text-base font-bold leading-none tabular-nums sm:text-[21px] ${valueTone}`}>
        {value}
      </p>
      <p className={`mt-1.5 hidden text-xs leading-snug sm:block ${inverted ? 'text-card/80' : 'text-muted'}`}>
        {note}
      </p>
    </div>
  )
}

export default function SummaryCards({ income, expense, balance, count, incomeCount, period }) {
  const negative = balance < 0
  const totalFlow = Math.max(income + expense, 0)
  const incomeShare = totalFlow > 0 ? Math.round((income / totalFlow) * 100) : 50

  return (
    <section
      aria-label="Ringkasan saldo tersaring"
      className={`overflow-hidden rounded-xl border shadow-[0_1px_2px_rgba(27,34,48,0.04)] ${
        negative ? 'border-madder-2 bg-madder text-card' : 'border-rule bg-card'
      }`}
    >
      <div className="grid grid-cols-2 sm:grid-cols-[1.45fr_1fr_1fr]">
        <div
          className={`col-span-2 px-4 py-3 sm:col-span-1 sm:px-5 sm:py-3.5 ${
            negative ? 'border-b border-card/20 sm:border-b-0 sm:border-r' : 'border-b border-rule sm:border-b-0 sm:border-r'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className={`text-xs font-semibold ${negative ? 'text-card/85' : 'text-muted'}`}>Saldo bersih</p>
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                negative ? 'bg-card/15 text-card' : 'bg-track text-ink-2'
              }`}
            >
              {period} · {formatNumber(count)} catatan
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
            <p
              className={`font-mono text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold leading-none tracking-tight tabular-nums ${
                negative ? 'text-card' : 'text-indigo'
              }`}
            >
              {formatCurrency(balance)}
            </p>
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                negative
                  ? 'border-card/40 bg-card/15 text-card'
                  : 'border-emerald/30 bg-emerald/10 text-emerald'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${negative ? 'bg-card' : 'bg-emerald'}`}
              />
              {negative ? 'Defisit' : 'Surplus'}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className={`flex h-1.5 flex-1 overflow-hidden rounded-full ${
                negative ? 'bg-card/20' : 'bg-track'
              }`}
            >
              <div
                className={`h-full transition-all duration-300 ${negative ? 'bg-card/85' : 'bg-emerald'}`}
                style={{ width: `${incomeShare}%` }}
              />
              <div
                className={`h-full transition-all duration-300 ${negative ? 'bg-card/35' : 'bg-madder'}`}
                style={{ width: `${100 - incomeShare}%` }}
              />
            </div>
            <span className={`font-mono text-[11px] tabular-nums ${negative ? 'text-card/85' : 'text-muted'}`}>
              {totalFlow > 0 ? `Masuk ${incomeShare}% · keluar ${100 - incomeShare}%` : 'Belum ada arus kas'}
            </span>
          </div>
        </div>

        <Figure
          label="Total pemasukan"
          value={`+${formatCurrency(income)}`}
          note={`${formatNumber(incomeCount)} transaksi masuk`}
          tone="emerald"
          inverted={negative}
        />
        <Figure
          label="Total pengeluaran"
          value={`−${formatCurrency(expense)}`}
          note={`${formatNumber(count - incomeCount)} transaksi keluar`}
          tone="madder"
          inverted={negative}
          last
        />
      </div>
    </section>
  )
}
