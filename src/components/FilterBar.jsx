import { useMemo } from 'react'
import { PRESET_RANGES, TYPES, TYPE_LABELS } from '../lib/constants'
import { daysAgoISO, startOfMonthISO } from '../lib/format'
import { EYEBROW, INPUT_CLS, PANEL } from '../lib/ui'

const label = 'mb-1 block font-mono text-[11px] uppercase tracking-[0.12em] text-muted'

export default function FilterBar({ filters, onChange, categories }) {
  const set = (key, value) => onChange({ ...filters, [key]: value })

  const activePreset = useMemo(() => {
    const { from, to, preset } = filters
    if (preset === '7d' && from === daysAgoISO(6)) return '7d'
    if (preset === '30d' && from === daysAgoISO(29)) return '30d'
    if (preset === 'bulan' && from === startOfMonthISO()) return 'bulan'
    return preset === 'all' && !from && !to ? 'all' : ''
  }, [filters])

  const applyPreset = (preset) => {
    if (preset === '7d') return onChange({ ...filters, preset, from: daysAgoISO(6), to: '' })
    if (preset === '30d') return onChange({ ...filters, preset, from: daysAgoISO(29), to: '' })
    if (preset === 'bulan') return onChange({ ...filters, preset, from: startOfMonthISO(), to: '' })
    return onChange({ ...filters, preset: 'all', from: '', to: '' })
  }

  const hasFilter =
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.from ||
    filters.to ||
    filters.search.trim()

  const clearAll = () =>
    onChange({ type: 'all', category: 'all', from: '', to: '', search: '', preset: 'all' })

  return (
    <section className={PANEL}>
      <div className="flex items-center justify-between gap-3 border-b border-rule bg-sheet-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-cover">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M7 12h10m-7 6h4" />
          </svg>
          <span className={EYEBROW}>Saring buku</span>
        </div>
        {hasFilter && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex cursor-pointer items-center gap-1 px-1 py-0.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted transition hover:text-stamp"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
            Bersihkan
          </button>
        )}
      </div>

      <div className="p-3">
        <div className="flex flex-wrap gap-1">
          {PRESET_RANGES.map((r) => {
            const active = activePreset === r.id
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => applyPreset(r.id)}
                aria-pressed={active}
                className={`cursor-pointer border px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition ${
                  active
                    ? 'border-cover bg-cover text-paper'
                    : 'border-rule bg-sheet text-ink-2 hover:border-cover hover:text-cover'
                }`}
              >
                {r.label}
              </button>
            )
          })}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-type" className={label}>
              Tipe
            </label>
            <select
              id="filter-type"
              value={filters.type}
              onChange={(e) => set('type', e.target.value)}
              className={`${INPUT_CLS} cursor-pointer`}
            >
              <option value="all">Semua</option>
              <option value={TYPES.INCOME}>{TYPE_LABELS[TYPES.INCOME]}</option>
              <option value={TYPES.EXPENSE}>{TYPE_LABELS[TYPES.EXPENSE]}</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className={label}>
              Kategori
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => set('category', e.target.value)}
              className={`${INPUT_CLS} cursor-pointer`}
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.filterValue || c.id} value={c.filterValue || c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-from" className={label}>
              Dari tanggal
            </label>
            <input
              id="filter-from"
              type="date"
              value={filters.from}
              onChange={(e) => set('from', e.target.value)}
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label htmlFor="filter-to" className={label}>
              Sampai tanggal
            </label>
            <input
              id="filter-to"
              type="date"
              value={filters.to}
              onChange={(e) => set('to', e.target.value)}
              className={INPUT_CLS}
            />
          </div>
        </div>

        <div className="mt-2">
          <label htmlFor="filter-search" className={label}>
            Cari catatan / tag
          </label>
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.3-4.3M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" />
            </svg>
            <input
              id="filter-search"
              type="search"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder="Ketik kata kunci…"
              className={`${INPUT_CLS} pl-8`}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
