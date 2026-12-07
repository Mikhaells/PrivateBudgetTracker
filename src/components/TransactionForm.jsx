import { useEffect, useRef, useState } from 'react'
import { CATEGORY_ICONS, LIMITS, TYPES, TYPE_LABELS } from '../lib/constants'
import { MAX_AMOUNT_DIGITS, amountFromInput, formatAmountInput, hasTooManyAmountDigits, onlyDigits } from '../lib/format'
import { categoryList, pickCategory, toForm } from '../lib/transactionForm'
import { FIELD_LABEL, INPUT_CLS, PANEL } from '../lib/ui'
import TagInput from './TagInput'
import Calculator from './Calculator'

const overLimitMessage = `Jumlah maksimal ${MAX_AMOUNT_DIGITS} digit. Perkecil sebelum menyimpan.`

export default function TransactionForm({ initial, onSubmit, onCancel, suggestedTags, categories }) {
  const [form, setForm] = useState(() => toForm(initial, categories))
  const [calcOpen, setCalcOpen] = useState(false)
  const [amountError, setAmountError] = useState(() =>
    initial && hasTooManyAmountDigits(initial.amount) ? overLimitMessage : ''
  )
  const initialRef = useRef(initial)
  const amountRef = useRef(null)

  // Reset hanya saat target edit berubah. Perubahan kategori tidak boleh
  // menghapus jumlah/catatan yang sedang diketik.
  useEffect(() => {
    if (initialRef.current === initial) return
    initialRef.current = initial
    setForm(toForm(initial, categories))
    setAmountError(initial && hasTooManyAmountDigits(initial.amount) ? overLimitMessage : '')
  }, [initial, categories])

  const set = (key, value) => {
    if (key === 'amount') setAmountError('')
    setForm((f) => ({ ...f, [key]: value }))
  }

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
    const list = categoryList(categories, form.type)
    const categoryValid = initial
      ? Boolean(form.category)
      : list.some((category) => category.id === form.category)
    if (hasTooManyAmountDigits(form.amount)) {
      setAmountError(overLimitMessage)
      amountRef.current?.focus()
      return
    }
    const amount = amountFromInput(form.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setAmountError('Masukkan jumlah lebih dari 0.')
      amountRef.current?.focus()
      return
    }
    if (!form.date || !categoryValid) return
    setAmountError('')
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
      className={`${PANEL} scroll-mt-24 overflow-hidden ${isEdit ? 'border-madder ring-2 ring-madder/20' : ''}`}
    >
      <div className="flex items-center justify-between border-b border-dashed border-rule bg-track/50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-indigo text-card">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
            </svg>
          </span>
          <h2 className="text-sm font-bold tracking-tight text-indigo">Catat transaksi</h2>
        </div>
        <span
          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
            isEdit ? 'bg-madder/15 text-madder' : 'border border-rule bg-card text-muted'
          }`}
        >
          {isEdit ? 'Mode edit' : 'Baru'}
        </span>
      </div>

      <div className="p-3">
        {isEdit && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-ochre/35 bg-ochre/10 px-3 py-2.5 text-xs leading-relaxed text-ink">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ochre">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7m-1.4-9.4a2 2 0 1 1 2.8 2.8L11 17l-4 1 1-4 9.6-9.4z" />
            </svg>
            <span>
              Mengubah transaksi lama.{' '}
              <button type="button" onClick={onCancel} className="cursor-pointer font-semibold text-madder underline underline-offset-2 hover:text-madder-2">
                Batalkan edit
              </button>
            </span>
          </div>
        )}

        {/* Toggle tipe */}
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-rule bg-track/70 p-1">
          {[TYPES.EXPENSE, TYPES.INCOME].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => switchType(t)}
              aria-pressed={form.type === t}
              className={`cursor-pointer rounded-md py-2 text-sm font-semibold transition duration-150 ${
                form.type === t
                  ? t === TYPES.EXPENSE
                    ? 'bg-madder text-card shadow-xs'
                    : 'bg-emerald text-card shadow-xs'
                  : 'text-ink-2 hover:bg-card/70 hover:text-ink'
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        {/* Jumlah */}
        <div className="mt-2">
          <label htmlFor="form-amount" className={FIELD_LABEL}>
            Jumlah
          </label>
          <div className={`relative border-b-2 ${amountError ? 'border-madder' : 'border-indigo/75 focus-within:border-indigo'}`}>
            <span className={`pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 font-mono text-sm font-bold ${isExpense ? 'text-madder' : 'text-emerald'}`}>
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
              aria-invalid={Boolean(amountError)}
              className="w-full bg-transparent py-1 pl-7 pr-10 font-mono text-2xl font-bold tabular-nums text-ink placeholder:text-muted focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setCalcOpen((o) => !o)}
              aria-label={calcOpen ? 'Tutup kalkulator' : 'Buka kalkulator'}
              title="Kalkulator"
              className={`absolute right-0 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-md transition ${
                calcOpen ? 'bg-indigo text-card' : 'text-muted hover:bg-track hover:text-indigo'
              }`}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4">
                <rect x="5" y="2" width="14" height="20" rx="2" />
                <path strokeLinecap="round" d="M8 6h8" />
                <path strokeLinecap="round" d="M8 11h.01M12 11h.01M16 11h.01M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01M16 17h.01" />
              </svg>
            </button>
          </div>
          {amountError && (
            <p role="alert" className="mt-1 text-xs font-medium text-madder">
              {amountError}
            </p>
          )}
          {calcOpen && (
            <div className="mt-2.5">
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
        <div className="mt-2">
          <label htmlFor="form-date" className={FIELD_LABEL}>
            Tanggal
          </label>
          <input
            id="form-date"
            type="date"
            value={form.date}
            onChange={(e) => set('date', e.target.value)}
            className={`${INPUT_CLS} py-1.5 font-mono`}
            required
          />
        </div>

        {/* Kategori */}
        <div className="mt-2">
          <p id="form-category-label" className={FIELD_LABEL}>
            Kategori
          </p>
          {categoryOptions.length ? (
            <div role="radiogroup" aria-labelledby="form-category-label" className="grid grid-cols-2 gap-1.5">
              {categoryOptions.map((c) => {
                const active = form.category === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => set('category', c.id)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11.5px] font-semibold transition duration-150 ${
                      active
                        ? 'border-indigo bg-indigo text-card shadow-xs'
                        : 'border-rule bg-card text-ink-2 hover:border-indigo/40 hover:bg-track/60 hover:text-ink'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-5 w-5 shrink-0 place-items-center rounded border"
                      style={
                        active
                          ? { backgroundColor: 'rgba(255,255,255,0.14)', borderColor: 'rgba(228,168,71,0.55)', color: '#e4a847' }
                          : { backgroundColor: `${c.color}16`, borderColor: `${c.color}40`, color: c.color }
                      }
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d={CATEGORY_ICONS[c.icon] || CATEGORY_ICONS[c.id] || CATEGORY_ICONS.lainnya}
                        />
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">{c.label}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-rule bg-track/50 px-3 py-3 text-xs leading-relaxed text-muted">
              Belum ada kategori {TYPE_LABELS[form.type]?.toLowerCase()}. Tambahkan lewat menu{' '}
              <strong className="text-ink">Kategori</strong> di atas sebelum menyimpan transaksi.
            </p>
          )}
        </div>

        {/* Catatan */}
        <div className="mt-2">
          <label htmlFor="form-note" className={FIELD_LABEL}>
            Catatan
          </label>
          <input
            id="form-note"
            type="text"
            value={form.note}
            onChange={(e) => set('note', e.target.value)}
            placeholder="Contoh: belanja mingguan di pasar"
            maxLength={LIMITS.note}
            className={`${INPUT_CLS} py-1.5`}
          />
        </div>

        {/* Tag */}
        <div className="mt-2">
          <label htmlFor="form-tags" className={FIELD_LABEL}>
            Tag
          </label>
          <TagInput id="form-tags" value={form.tags} onChange={(tags) => set('tags', tags)} suggestions={suggestedTags} />
        </div>

        <button
          type="submit"
          disabled={!isEdit && !categoryOptions.length}
          className="mt-2.5 w-full cursor-pointer rounded-lg bg-indigo py-2 text-sm font-bold text-card transition duration-150 hover:bg-indigo-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isEdit ? 'Simpan perubahan' : 'Catat transaksi'}
        </button>
      </div>
    </form>
  )
}
