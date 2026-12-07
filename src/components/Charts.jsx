import { Bar, Doughnut } from 'react-chartjs-2'
import { formatCurrency, formatNumber } from '../lib/format'

const SANS = "'Golos Text', ui-sans-serif, system-ui, sans-serif"
const MONO = "'JetBrains Mono', ui-monospace, monospace"

function formatAxisTick(v) {
  if (v === 0) return '0'
  if (Math.abs(v) >= 1_000_000) {
    return `${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  }
  if (Math.abs(v) >= 1_000) {
    return `${Math.round(v / 1_000)} rb`
  }
  return formatNumber(v)
}

const baseTooltip = {
  backgroundColor: '#fcfbf8',
  borderColor: '#d9d2c5',
  borderWidth: 1,
  titleColor: '#1b2230',
  bodyColor: '#434b59',
  padding: 10,
  cornerRadius: 8,
  titleFont: { family: SANS, size: 12, weight: 700 },
  bodyFont: { family: MONO, size: 12 },
  displayColors: true,
  boxWidth: 10,
  boxHeight: 10,
  usePointStyle: false,
}

export function ExpenseDoughnut({ data }) {
  const labels = data.map((d) => d.label)
  const values = data.map((d) => d.value)
  const colors = data.map((d) => d.color)
  const total = values.reduce((a, b) => a + b, 0)

  const chartData = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: colors,
        borderColor: '#fcfbf8',
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseTooltip,
        callbacks: {
          label: (ctx) => {
            const pct = total ? ((ctx.parsed / total) * 100).toFixed(1) : 0
            return ` ${ctx.label}: ${formatCurrency(ctx.parsed)} (${pct}%)`
          },
        },
      },
    },
  }

  return (
    <div className="flex flex-col items-center gap-6 md:flex-row md:items-center md:justify-center md:gap-10">
      <div className="relative h-56 w-56 shrink-0 sm:h-64 sm:w-64">
        <Doughnut data={chartData} options={options} />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-xs font-medium text-muted">Total keluar</p>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-indigo sm:text-lg">
            {total ? formatCurrency(total) : '—'}
          </p>
        </div>
      </div>

      <ul className="grid w-full max-w-md grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1">
        {data.map((d) => {
          const pct = total ? Math.round((d.value / total) * 100) : 0
          return (
            <li key={d.label} className="flex items-center justify-between gap-3 rounded-lg border border-rule bg-track/35 px-3 py-1.5 text-xs">
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-xs" style={{ backgroundColor: d.color }} />
                <span className="truncate font-semibold text-ink">{d.label}</span>
              </span>
              <span className="shrink-0 font-mono font-bold tabular-nums text-ink-2">
                {pct}% · {formatCurrency(d.value)}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function ExpenseBar({ data }) {
  const labels = data.map((d) => d.label)
  const values = data.map((d) => d.value)
  const colors = data.map((d) => d.color)

  const chartData = {
    labels,
    datasets: [
      {
        label: 'Pengeluaran',
        data: values,
        backgroundColor: colors,
        borderRadius: 4,
        maxBarThickness: 38,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { ...baseTooltip, callbacks: { label: (ctx) => ` ${formatCurrency(ctx.parsed.y)}` } },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: '#d9d2c5' },
        ticks: { maxRotation: 35, font: { family: SANS, size: 11 }, color: '#434b59' },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(27, 34, 48, 0.08)' },
        border: { display: false },
        ticks: { callback: formatAxisTick, font: { family: MONO, size: 11 }, color: '#59606e' },
      },
    },
  }

  return (
    <div className="h-64">
      <Bar data={chartData} options={options} />
    </div>
  )
}

export function MonthlyBar({ labels, income, expense }) {
  const chartData = {
    labels,
    datasets: [
      { label: 'Pemasukan', data: income, backgroundColor: '#166b4b', borderRadius: 4, maxBarThickness: 24 },
      { label: 'Pengeluaran', data: expense, backgroundColor: '#b43b2c', borderRadius: 4, maxBarThickness: 24 },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        ...baseTooltip,
        callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: '#d9d2c5' },
        ticks: { font: { family: MONO, size: 11 }, color: '#434b59' },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(27, 34, 48, 0.08)' },
        border: { display: false },
        ticks: { callback: formatAxisTick, font: { family: MONO, size: 11 }, color: '#59606e' },
      },
    },
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-end gap-4 text-xs font-semibold text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-emerald" />
          Pemasukan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-madder" />
          Pengeluaran
        </span>
      </div>
      <div className="h-[228px]">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  )
}

export function ChartEmpty({ message }) {
  return (
    <div className="grid h-64 place-items-center rounded-lg border border-dashed border-rule-strong bg-track/50 text-center">
      <div className="flex flex-col items-center gap-2 px-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-7 w-7 text-muted">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18M7 15l4-4 3 3 5-6" />
        </svg>
        <span className="text-xs font-medium text-muted">{message}</span>
      </div>
    </div>
  )
}
