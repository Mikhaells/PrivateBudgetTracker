import { useEffect, useRef, useState } from 'react'
import {
  CATEGORY_COLOR_CHOICES,
  CATEGORY_ICON_CHOICES,
  CATEGORY_ICONS,
  LIMITS,
  TYPES,
  TYPE_LABELS,
} from '../lib/constants'
import { amountFromInput, formatAmountInput, slugify } from '../lib/format'
import { BTN_SOLID, EYEBROW, INPUT_CLS } from '../lib/ui'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const label = 'mb-1 block font-mono text-[11px] uppercase tracking-[0.12em] text-muted'

function CategoryItem({ cat, onEdit, onDelete }) {
  return (
    <div className="flex items-center gap-2.5 border border-rule px-2.5 py-2 transition hover:border-cover/40 hover:bg-sheet-2">
      <span
        className="grid h-8 w-8 shrink-0 place-items-center border"
        style={{ backgroundColor: `${cat.color}14`, borderColor: `${cat.color}55`, color: cat.color }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[cat.icon] || CATEGORY_ICONS[cat.id] || CATEGORY_ICONS.lainnya} />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-ink">{cat.label}</p>
        <p className="truncate font-mono text-[11px] text-muted">
          {cat.id}
          {cat.type === TYPES.EXPENSE && Number(cat.budget) > 0 && (
            <span> · {formatAmountInput(String(cat.budget))}</span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={() => onEdit(cat)}
          aria-label={`Edit ${cat.label}`}
          title={`Edit ${cat.label}`}
          className="grid h-8 w-8 cursor-pointer place-items-center border border-transparent text-muted transition hover:border-cover hover:bg-cover/10 hover:text-cover"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7m-1.4-9.4a2 2 0 1 1 2.8 2.8L11 17l-4 1 1-4 9.6-9.4z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => onDelete(cat)}
          aria-label={`Hapus ${cat.label}`}
          title={`Hapus ${cat.label}`}
          className="grid h-8 w-8 cursor-pointer place-items-center border border-transparent text-muted transition hover:border-stamp hover:bg-stamp/10 hover:text-stamp"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>
    </div>
  )
}

export default function CategoryManager({ categories, onSave, onDelete, onClose }) {
  const [type, setType] = useState(TYPES.EXPENSE)
  const [editing, setEditing] = useState(null)
  const [labelValue, setLabelValue] = useState('')
  const [icon, setIcon] = useState('lainnya')
  const [color, setColor] = useState(CATEGORY_COLOR_CHOICES[0])
  const [budget, setBudget] = useState('')
  const formRef = useRef(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab' || !dialog) return
      const list = Array.from(dialog.querySelectorAll(FOCUSABLE))
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    dialog?.querySelector('input, button')?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const resetForm = () => {
    setEditing(null)
    setLabelValue('')
    setIcon('lainnya')
    setColor(CATEGORY_COLOR_CHOICES[0])
    setBudget('')
  }

  const switchType = (t) => {
    if (editing) resetForm()
    setType(t)
  }

  const startEdit = (cat) => {
    setType(cat.type)
    setEditing(cat)
    setLabelValue(cat.label)
    setIcon(cat.icon || cat.id || 'lainnya')
    setColor(cat.color || CATEGORY_COLOR_CHOICES[0])
    setBudget(cat.budget ? formatAmountInput(String(cat.budget)) : '')
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const cleanLabel = labelValue.trim().slice(0, LIMITS.label)
    if (!cleanLabel) return

    let id = editing ? editing.id : slugify(cleanLabel) || 'kategori'
    if (!editing) {
      const ids = new Set(categories[type].map((c) => c.id))
      const base = id
      let n = 2
      while (ids.has(id)) id = `${base}-${n++}`
    }

    const budgetValue = type === TYPES.EXPENSE ? amountFromInput(budget) : 0
    if (type === TYPES.EXPENSE && budget && (!Number.isFinite(budgetValue) || budgetValue <= 0)) return

    const data = {
      id,
      type,
      label: cleanLabel,
      icon,
      color,
      ...(type === TYPES.EXPENSE ? { budget: budgetValue } : {}),
    }
    const saved = onSave(data, !editing)
    if (saved !== false) resetForm()
  }

  const handleDelete = (cat) => {
    if (!onDelete(cat)) return
    if (editing?.id === cat.id && editing.type === cat.type) resetForm()
  }

  const list = categories[type] || []

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="kategori-manager-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden border border-cover bg-sheet shadow-[0_18px_44px_rgba(14,59,49,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-cover-2 bg-cover px-4 py-3 text-paper">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h10M4 18h6" />
            </svg>
            <h2 id="kategori-manager-title" className="text-base font-bold tracking-tight">
              Kelola Kategori
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid h-8 w-8 cursor-pointer place-items-center text-paper/70 transition hover:bg-paper/10 hover:text-paper"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="grid grid-cols-2 border border-rule">
            {[TYPES.EXPENSE, TYPES.INCOME].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => switchType(t)}
                className={`cursor-pointer py-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition ${
                  type === t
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

          <div className="mt-3 space-y-1.5">
            {list.length ? (
              list.map((c) => <CategoryItem key={c.id} cat={c} onEdit={startEdit} onDelete={handleDelete} />)
            ) : (
              <p className="border border-dashed border-rule bg-sheet-2 px-4 py-5 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                Belum ada kategori {TYPE_LABELS[type]?.toLowerCase() || ''}
              </p>
            )}
          </div>

          <form ref={formRef} onSubmit={handleSubmit} className="mt-4 scroll-mt-4 border border-rule bg-sheet-2 p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                {editing ? `Edit "${editing.label}"` : 'Tambah kategori baru'}
              </h3>
              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.08em] text-muted transition hover:text-stamp"
                >
                  Batal
                </button>
              )}
            </div>

            <div className="mt-3">
              <label htmlFor="kategori-nama" className={label}>
                Nama kategori
              </label>
              <input
                id="kategori-nama"
                type="text"
                value={labelValue}
                onChange={(e) => setLabelValue(e.target.value)}
                placeholder="Contoh: Makanan & Minuman"
                maxLength={LIMITS.label}
                className={INPUT_CLS}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={label}>Ikon</label>
                <div className="grid grid-cols-6 gap-1">
                  {CATEGORY_ICON_CHOICES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setIcon(id)}
                      aria-label={`Ikon ${id}`}
                      className={`grid h-8 w-full cursor-pointer place-items-center border transition ${
                        icon === id
                          ? 'border-cover bg-cover text-paper'
                          : 'border-rule bg-sheet text-ink-2 hover:border-cover hover:text-cover'
                      }`}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d={CATEGORY_ICONS[id]} />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={label}>Warna</label>
                <div className="grid grid-cols-6 gap-1">
                  {CATEGORY_COLOR_CHOICES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={`Warna ${c}`}
                      className={`h-8 w-full cursor-pointer border transition ${
                        color === c
                          ? 'scale-105 border-ink ring-2 ring-cover/40'
                          : 'border-rule hover:scale-105'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>

                {type === TYPES.EXPENSE && (
                  <div className="mt-3">
                    <label htmlFor="kategori-anggaran" className={label}>
                      Anggaran / bulan (opsional)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-muted">
                        Rp
                      </span>
                      <input
                        id="kategori-anggaran"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={budget}
                        onChange={(e) => setBudget(formatAmountInput(e.target.value))}
                        placeholder="1.000.000"
                        className={`${INPUT_CLS} pl-8 font-mono`}
                      />
                    </div>
                    <p className={`${EYEBROW} mt-1 leading-relaxed`}>Kosongkan bila tidak dipantau · maks. 12 digit.</p>
                  </div>
                )}
              </div>
            </div>

            <button type="submit" className={`${BTN_SOLID} mt-3 w-full py-2.5 font-mono text-[11px] uppercase tracking-[0.12em]`}>
              {editing ? 'Simpan perubahan' : 'Tambah kategori'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
