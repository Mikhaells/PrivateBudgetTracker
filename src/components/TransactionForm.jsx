import { useEffect, useRef, useState } from 'react'
import { CATEGORY_ICONS, LIMITS, TYPES, TYPE_LABELS } from '../lib/constants'
import { amountFromInput, formatAmountInput, onlyDigits } from '../lib/format'
import { categoryList, pickCategory, toForm } from '../lib/transactionForm'
import { INPUT_CLS } from '../lib/ui'
import TagInput from './TagInput'
import Calculator from './Calculator'

const fieldLabel = 'mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-muted'

export default function TransactionForm({ initial, onSubmit, onCancel, suggestedTags, categories }) {
  const [form, setForm] = useState(() => toForm(initial, categories))
  const [calcOpen, setCalcOpen] = useState(false)
  const initialRef = useRef(initial)
  const amountRef = useRef(null)

  // Reset hanya saat target edit berubah. Perubahan kategori tidak boleh
  // menghapus jumlah/catatan yang sedang diketik.
  useEffect(() => {
    if (initialRef.current === initial) return
    initialRef.current = initial
    setForm(toForm(initial, categories))
  }, [initial, categories])

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const handleAmountChange = (e) => {
    const raw = e.target.value
    const formatted = formatAmountInput(raw)
    const caret = e.target.selectionStart ?? raw.length
    const digitsBefore = Math.min(onlyDigits(raw.slice(0, caret)).length, onlyDigits(formatted).length)

    let pos = 0
    let count = 0
    for (let i = 0; i < formatted.length; i++) {
      if (formatted[i] >= '0' && formatted[i] <= '9') {
        count += 1
        if (count === digitsBefore) {
          pos = i + 1
          break
        }
      }
    }
    if (digitsBefore === 0) pos = 0
    if (digitsBefore >= onlyDigits(formatted).length) pos = formatted.length

    set('amount', formatted)
    requestAnimationFrame(() => {
      if (document.activeElement === e.target) e.target.setSelectionRange(pos, pos)
    })
  }

  useEffect(() => {
    if (initial) return
    setForm((f) => {
      const list = categoryList(categories, f.type)
      return { ...f, category: pickCategory(list, f.category) }
    })
  }, [categories, initial])

  const switchType = (type) => {
    const list = categoryList(categories, type)
    setForm((f) => ({
      ...f,
      type,
      category: pickCategory(list, f.category),
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const amount = amountFromInput(form.amount)
    const list = categoryList(categories, form.type)
    const categoryValid = initial
      ? Boolean(form.category)
      : list.some((category) => category.id === form.category)
    if (!form.date || !Number.isFinite(amount) || amount <= 0 || !categoryValid) return
    onSubmit({ ...form, amount, tags: form.tags })
    if (!initial) {
      setForm((f) => {
        const nextList = categoryList(categories, f.type)
        return {
          type: f.type,
          amount: '',
          category: nextList[0]?.id || '',
          date: f.date,
          note: '',
          tags: [],
        }
      })
    }
  }

  const isEdit = Boolean(initial)
  const isExpense = form.type === TYPES.EXPENSE
  const categoryOptions = categoryList(categories, form.type)

  return (
    <form
      id="catat"
      onSubmit={handleSubmit}
      className={`scroll-mt-24 border bg-sheet ${isEdit ? 'border-stamp ring-1 ring-stamp' : 'border-rule'}`}
    >
      <div className="flex items-center justify-between border-b border-rule bg-sheet-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center bg-cover text-paper">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 4h14v16H5zM9 4v16M12 9h4M12 13h4" />
            </svg>
          </span>
          <h2 className="text-sm font-bold tracking-tight text-ink">Slip transaksi</h2>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          {isEdit ? 'Mode edit' : 'Baru'}
        </span>
      </div>

      <div className="p-4">
        {isEdit && (
          <div className="mb-4 flex items-start gap-2 border border-warn/40 bg-warn/5 px-3 py-2.5 text-xs leading-relaxed text-warn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 h-3.5 w-3.5 shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7m-1.4-9.4a2 2 0 1 1 2.8 2.8L11 17l-4 1 1-4 9.6-9.4z" />
            </svg>
            <span>
              Mengubah transaksi lama.{' '}
              <button type="button" onClick={onCancel} className="cursor-pointer font-semibold underline underline-offset-2 hover:text-stamp-2">
                Batalkan edit
              </button>
            </span>
          </div>
        )}

        {/* Toggle tipe */}
        <div className="grid grid-cols-2 border border-rule">
          {[TYPES.EXPENSE, TYPES.INCOME].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => switchType(t)}
              aria-pressed={form.type === t}
              className={`cursor-pointer py-2.5 text-sm font-semibold transition ${
                form.type === t
                  ? t === TYPES.EXPENSE
                    ? 'bg-stamp text-paper'
                    : 'bg-credit text-paper'
                  : 'bg-sheet-2 text-muted hover:bg-sheet hover:text-ink'
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        {/* Jumlah */}
        <div className="mt-4">
          <label htmlFor="form-amount" className={fieldLabel}>
            Jumlah
          </label>
          <div className="relative border-b-2 border-ink/70 focus-within:border-cover">
            <span className={`pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 font-mono text-sm font-bold ${isExpense ? 'text-stamp' : 'text-credit'}`}>
              Rp
            </span>
            <input
              ref={amountRef}
              id="form-amount"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={form.amount}
              onChange={handleAmountChange}
              placeholder="0"
              className="w-full bg-transparent py-2 pl-7 pr-10 font-mono text-2xl font-bold text-ink placeholder:text-muted focus:outline-none"
              required
            />
            <button
              type="button"
              onClick={() => setCalcOpen((o) => !o)}
              aria-label={calcOpen ? 'Tutup kalkulator' : 'Buka kalkulator'}
              title="Kalkulator"
              className={`absolute right-0 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center transition ${
                calcOpen ? 'bg-cover text-paper' : 'text-muted hover:bg-sheet-2 hover:text-cover'
              }`}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <rect x="5" y="2" width="14" height="20" rx="1" />
                <path strokeLinecap="round" d="M8 6h8" />
                <path strokeLinecap="round" d="M8 11h.01M12 11h.01M16 11h.01M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01M16 17h.01" />
              </svg>
            </button>
          </div>
          {calcOpen && (
            <div className="mt-2">
              <Calculator
                onApply={(value) => {
                  set('amount', value)
                  setCalcOpen(false)
                  amountRef.current?.focus()
                }}
                onClose={() => setCalcOpen(false)}
              />
            </div>
          )}
        </div>

        {/* Tanggal */}
        <div className="mt-4">
          <label htmlFor="form-date" className={fieldLabel}>
            Tanggal
          </label>
          <input
            id="form-date"
            type="date"
            value={form.date}
            onChange={(e) => set('date', e.target.value)}
            className={INPUT_CLS}
            required
          />
        </div>

        {/* Kategori */}
        <div className="mt-4">
          <p id="form-category-label" className={fieldLabel}>
            Kategori
          </p>
          {categoryOptions.length ? (
            <div role="radiogroup" aria-labelledby="form-category-label" className="grid grid-cols-2 gap-px bg-rule">
              {categoryOptions.map((c) => {
                const active = form.category === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => set('category', c.id)}
                    className={`flex cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-cover text-paper'
                        : 'bg-sheet text-ink-2 hover:bg-sheet-2 hover:text-ink'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={active ? 'currentColor' : c.color}
                      strokeWidth="2"
                      className="h-4 w-4 shrink-0"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d={CATEGORY_ICONS[c.icon] || CATEGORY_ICONS[c.id] || CATEGORY_ICONS.lainnya}
                      />
                    </svg>
                    <span className="min-w-0 flex-1 truncate leading-snug">{c.label}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="border border-dashed border-rule bg-sheet-2 px-3 py-3 text-xs leading-relaxed text-muted">
              Belum ada kategori {TYPE_LABELS[form.type]?.toLowerCase()}. Tambahkan lewat menu{' '}
              <strong className="text-ink">Kategori</strong> di atas sebelum menyimpan transaksi.
            </p>
          )}
        </div>

        {/* Catatan */}
        <div className="mt-4">
          <label htmlFor="form-note" className={fieldLabel}>
            Catatan
          </label>
          <input
            id="form-note"
            type="text"
            value={form.note}
            onChange={(e) => set('note', e.target.value)}
            placeholder="Contoh: belanja mingguan di pasar"
            maxLength={LIMITS.note}
            className={INPUT_CLS}
          />
        </div>

        {/* Tag */}
        <div className="mt-4">
          <label htmlFor="form-tags" className={fieldLabel}>
            Tag
          </label>
          <TagInput id="form-tags" value={form.tags} onChange={(tags) => set('tags', tags)} suggestions={suggestedTags} />
        </div>

        <button
          type="submit"
          disabled={!isEdit && !categoryOptions.length}
          className="mt-5 w-full cursor-pointer border border-cover-2 bg-cover py-3 text-sm font-bold uppercase tracking-[0.1em] text-paper transition hover:bg-cover-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isEdit ? 'Simpan perubahan' : 'Catat transaksi'}
        </button>
      </div>
    </form>
  )
}
