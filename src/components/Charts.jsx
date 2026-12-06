import { Bar, Doughnut } from 'react-chartjs-2'
import { formatCurrency, formatNumber } from '../lib/format'
import useMediaQuery from '../lib/useMediaQuery'

const MONO = "'Courier Prime', ui-monospace, monospace"

const baseTooltip = {
  backgroundColor: '#f8faf5',
  borderColor: '#c3cec4',
  borderWidth: 1,
  titleColor: '#15231d',
  bodyColor: '#3c4d45',
  padding: 10,
  cornerRadius: 0,
  titleFont: { family: MONO, size: 12, weight: 700 },
  bodyFont: { family: MONO, size: 12 },
  displayColors: true,
  boxWidth: 8,
  boxHeight: 8,
  usePointStyle: false,
}

export function ExpenseDoughnut({ data }) {
  const labels = data.map((d) => d.label)
  const values = data.map((d) => d.value)
  const colors = data.map((d) => d.color)
  const total = values.reduce((a, b) => a + b, 0)
  const isMobile = useMediaQuery('(max-width: 767px)')

  const chartData = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: colors,
        borderColor: '#f8faf5',
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: isMobile ? '66%' : '60%',
    plugins: {
      legend: {
        position: isMobile ? 'bottom' : 'right',
        labels: {
          boxWidth: 9,
          boxHeight: 9,
          padding: isMobile ? 8 : 12,
          usePointStyle: false,
          font: { family: MONO, size: 11 },
        },
      },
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
    <div className={`relative ${isMobile ? 'h-[21rem]' : 'h-72'}`}>
      <Doughnut data={chartData} options={options} />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center md:pr-40">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Total keluar</p>
        <p className="mt-1 font-mono text-lg font-bold tabular-nums text-ink">
          {total ? formatCurrency(total) : '—'}
        </p>
      </div>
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
        borderRadius: 0,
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
        border: { color: '#c3cec4' },
        ticks: { maxRotation: 45, font: { family: MONO, size: 10 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(21, 35, 29, 0.10)' },
        border: { display: false },
        ticks: { callback: (v) => formatNumber(v), font: { family: MONO, size: 10 } },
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
      { label: 'Masuk', data: income, backgroundColor: '#0f6b50', borderRadius: 0, maxBarThickness: 22 },
      { label: 'Keluar', data: expense, backgroundColor: '#b3261e', borderRadius: 0, maxBarThickness: 22 },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { boxWidth: 9, boxHeight: 9, padding: 12, font: { family: MONO, size: 10 } },
      },
      tooltip: {
        ...baseTooltip,
        callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: '#c3cec4' },
        ticks: { font: { family: MONO, size: 10 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(21, 35, 29, 0.10)' },
        border: { display: false },
        ticks: { callback: (v) => formatNumber(v), font: { family: MONO, size: 10 } },
      },
    },
  }

  return (
    <div className="h-64">
      <Bar data={chartData} options={options} />
    </div>
  )
}

export function ChartEmpty({ message }) {
  return (
    <div className="grid h-64 place-items-center border border-dashed border-rule bg-sheet-2 text-center">
      <div className="flex flex-col items-center gap-2 px-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-7 w-7 text-muted">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18M7 15l4-4 3 3 5-6" />
        </svg>
        <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">{message}</span>
      </div>
    </div>
  )
}
