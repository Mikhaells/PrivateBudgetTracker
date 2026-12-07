import { useMemo } from 'react'
import { PRESET_RANGES, TYPES, TYPE_LABELS } from '../lib/constants'
import { presetRange } from '../lib/format'
import { PANEL } from '../lib/ui'

const compactLabel = 'mb-1 block text-[11px] font-semibold text-ink-2'
const compactInput =
  'w-full rounded-lg border border-rule bg-track/55 px-2.5 py-1.5 text-xs text-ink placeholder:text-muted transition duration-150 focus:border-indigo focus:bg-card focus:outline-none focus:ring-2 focus:ring-indigo/15'

export default function FilterBar({ filters, onChange, categories }) {
  const set = (key, value) => onChange({ ...filters, [key]: value })

  const activePreset = useMemo(() => {
    const { from, to, preset } = filters
    if (preset === 'all') return !from && !to ? 'all' : ''
    if (!['7d', '30d', 'bulan'].includes(preset)) return ''
    const range = presetRange(preset)
    return from === range.from && to === range.to ? preset : ''
  }, [filters])

  const applyPreset = (preset) => {
    onChange({ ...filters, preset, ...presetRange(preset) })
  }

  const hasFilter =
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    (!activePreset && (filters.from || filters.to)) ||
    filters.search.trim()

  const clearAll = () =>
    onChange({ type: 'all', category: 'all', from: '', to: '', search: '', preset: 'all' })

  return (
    <section aria-label="Filter transaksi" className={`${PANEL} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-rule bg-track/50 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-indigo">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M7 12h10m-7 6h4" />
          </svg>
          <h2 className="text-sm font-bold tracking-tight text-indigo">Filter</h2>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {PRESET_RANGES.map((r) => {
            const active = activePreset === r.id
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => applyPreset(r.id)}
                aria-pressed={active}
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold transition duration-150 ${
                  active
                    ? 'border-indigo bg-indigo text-card'
                    : 'border-rule bg-card text-ink-2 hover:border-indigo/45 hover:text-indigo'
                }`}
              >
                {r.label}
              </button>
            )
          })}
          {hasFilter && (
            <button
              type="button"
              onClick={clearAll}
              className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-madder transition hover:bg-madder/10"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
              Bersihkan
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="min-w-0">
          <label htmlFor="filter-type" className={compactLabel}>
            Tipe
          </label>
          <select
            id="filter-type"
            value={filters.type}
            onChange={(e) => set('type', e.target.value)}
            className={`${compactInput} cursor-pointer`}
          >
            <option value="all">Semua</option>
            <option value={TYPES.INCOME}>{TYPE_LABELS[TYPES.INCOME]}</option>
            <option value={TYPES.EXPENSE}>{TYPE_LABELS[TYPES.EXPENSE]}</option>
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-category" className={compactLabel}>
            Kategori
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => set('category', e.target.value)}
            className={`${compactInput} cursor-pointer`}
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.filterValue || c.id} value={c.filterValue || c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-from" className={compactLabel}>
            Dari
          </label>
          <input
            id="filter-from"
            type="date"
            value={filters.from}
            onChange={(e) => onChange({ ...filters, from: e.target.value, preset: 'custom' })}
            className={`${compactInput} font-mono`}
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-to" className={compactLabel}>
            Sampai
          </label>
          <input
            id="filter-to"
            type="date"
            value={filters.to}
            onChange={(e) => onChange({ ...filters, to: e.target.value, preset: 'custom' })}
            className={`${compactInput} font-mono`}
          />
        </div>

        <div className="col-span-2 min-w-0 sm:col-span-2 lg:col-span-1">
          <label htmlFor="filter-search" className={compactLabel}>
            Cari catatan / tag
          </label>
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.3-4.3M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" />
            </svg>
            <input
              id="filter-search"
              type="search"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder="Kata kunci / #tag…"
              className={`${compactInput} pl-8`}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
