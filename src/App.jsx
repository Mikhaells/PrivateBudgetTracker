import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import './lib/chartSetup'
import {
  CATEGORIES_KEY,
  DEFAULT_CATEGORIES,
  STORAGE_KEY,
  TAGS_KEY,
  TYPES,
  categoryMeta,
} from './lib/constants'
import {
  clearAll,
  createSeedTransactions,
  isSeeded,
  loadCategories,
  loadTags,
  loadTransactions,
  markSeeded,
  saveCategories,
  saveTags,
  saveTransactions,
  uid,
} from './lib/store'
import { summarize, expenseByCategory, monthlyComparison, allTags } from './lib/analytics'
import { exportCSV, exportPDF } from './lib/export'
import { applyBackup, writeBackupToStorage } from './lib/backup'
import { useDriveBackup } from './lib/useDriveBackup'
import SummaryCards from './components/SummaryCards'
import TransactionForm from './components/TransactionForm'
import FilterBar from './components/FilterBar'
import TransactionList from './components/TransactionList'
import ExportDropdown from './components/ExportDropdown'
import BudgetPanel from './components/BudgetPanel'
import CategoryManager from './components/CategoryManager'
import ConfirmDialog from './components/ConfirmDialog'
import { ChartEmpty, ExpenseBar, ExpenseDoughnut, MonthlyBar } from './components/Charts'
import { PANEL } from './lib/ui'

const RESTORE_SNAPSHOT_KEY = 'budget-tracker.restore-snapshot.v1'

const DEFAULT_FILTERS = {
  type: 'all',
  category: 'all',
  from: '',
  to: '',
  search: '',
  preset: 'all',
}

// Pastikan setiap kategori punya field `type` (data lama mungkin belum memilikinya).
function normalizeCategories(cats) {
  return {
    expense: (cats.expense || []).map((c) => ({ ...c, type: TYPES.EXPENSE })),
    income: (cats.income || []).map((c) => ({ ...c, type: TYPES.INCOME })),
  }
}

function defaultCategories() {
  return normalizeCategories(JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)))
}

export default function App() {
  const [transactions, setTransactions] = useState(() => {
    const existing = loadTransactions()
    if (existing.length) return existing
    if (isSeeded()) return []
    const seed = createSeedTransactions()
    if (saveTransactions(seed)) markSeeded()
    return seed
  })
  const [categories, setCategories] = useState(() => {
    const stored = loadCategories()
    if (stored) return normalizeCategories(stored)
    const seed = defaultCategories()
    saveCategories(seed)
    return seed
  })
  const [showCategories, setShowCategories] = useState(false)
  const [tags, setTags] = useState(() => loadTags())
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [hasRestoreSnapshot, setHasRestoreSnapshot] = useState(() => {
    try {
      return Boolean(localStorage.getItem(RESTORE_SNAPSHOT_KEY))
    } catch {
      return false
    }
  })
  const toastTimer = useRef(null)
  const toastId = useRef(0)
  const formRef = useRef(null)
  const unsavedRef = useRef({ transactions: false, categories: false, tags: false })
  const deletedRef = useRef([])

  useEffect(() => {
    if (editing) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [editing])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const showToast = useCallback((message, type = 'success', action = null) => {
    clearTimeout(toastTimer.current)
    toastId.current += 1
    setToast({ id: toastId.current, message, type, action })
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 2600)
  }, [])

  const catLabel = (type, id) => categoryMeta(type, id, categories).label

  useEffect(() => {
    const saved = saveCategories(categories)
    unsavedRef.current.categories = !saved
    if (!saved) {
      showToast('Gagal menyimpan kategori ke browser. Penyimpanan mungkin penuh atau diblokir.', 'danger')
    }
  }, [categories, showToast])

  useEffect(() => {
    const saved = saveTransactions(transactions)
    unsavedRef.current.transactions = !saved
    if (!saved) {
      showToast('Gagal menyimpan transaksi ke browser. Penyimpanan mungkin penuh atau diblokir.', 'danger')
    }
    const known = allTags(transactions)
    setTags((prev) => {
      const merged = [...new Set([...prev, ...known])]
      return merged.length === prev.length ? prev : merged
    })
  }, [transactions, showToast])

  useEffect(() => {
    const saved = saveTags(tags)
    unsavedRef.current.tags = !saved
    if (!saved) {
      showToast('Gagal menyimpan tag ke browser. Penyimpanan mungkin penuh atau diblokir.', 'danger')
    }
  }, [tags, showToast])

  // Sinkronkan state dengan tab lain agar daftar lama tidak menimpa data baru.
  // Data yang gagal ditulis ke LocalStorage tetap dipertahankan di memori.
  const syncFromStorage = useCallback(() => {
    const nextTransactions = loadTransactions()
    const storedCategories = loadCategories()
    const nextCategories = storedCategories ? normalizeCategories(storedCategories) : defaultCategories()
    const nextTags = loadTags()
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    const adopt = (key, prev, next) => (unsavedRef.current[key] || same(prev, next) ? prev : next)

    setTransactions((prev) => adopt('transactions', prev, nextTransactions))
    setCategories((prev) => adopt('categories', prev, nextCategories))
    setTags((prev) => adopt('tags', prev, nextTags))
  }, [])

  useEffect(() => {
    const onStorage = (event) => {
      if (
        event.key === null ||
        event.key === STORAGE_KEY ||
        event.key === TAGS_KEY ||
        event.key === CATEGORIES_KEY
      ) {
        syncFromStorage()
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncFromStorage()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', syncFromStorage)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', syncFromStorage)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [syncFromStorage])

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase()
    return transactions.filter((t) => {
      if (filters.type !== 'all' && t.type !== filters.type) return false
      if (filters.category !== 'all') {
        const [type, id] = String(filters.category).split(':')
        if (id ? t.type !== type || t.category !== id : t.category !== filters.category) return false
      }
      if (filters.from && t.date < filters.from) return false
      if (filters.to && t.date > filters.to) return false
      if (q) {
        const hay = `${t.note || ''} ${(t.tags || []).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [transactions, filters])

  const summary = useMemo(() => summarize(filtered), [filtered])
  const doughnutData = useMemo(() => expenseByCategory(filtered, categories), [filtered, categories])
  const monthly = useMemo(() => monthlyComparison(filtered), [filtered])
  const filterCategories = useMemo(() => {
    const list = []
    for (const type of [TYPES.EXPENSE, TYPES.INCOME]) {
      for (const c of categories[type] || []) {
        list.push({ ...c, filterValue: `${type}:${c.id}`, label: `${c.label} (${type === TYPES.INCOME ? 'Pemasukan' : 'Pengeluaran'})` })
      }
    }
    return list
  }, [categories])
  const filterKey = useMemo(() => JSON.stringify(filters), [filters])

  const handleAdd = (data) => {
    const t = { ...data, id: uid(), createdAt: Date.now() }
    setTransactions((prev) => [t, ...prev])
    setEditing(null)
    const known = allTags([...transactions, t])
    setTags((prev) => [...new Set([...prev, ...known])])
    showToast(`Transaksi "${t.note || catLabel(t.type, t.category)}" berhasil disimpan`)
  }

  const handleUpdate = (data) => {
    setTransactions((prev) => prev.map((t) => (t.id === editing.id ? { ...t, ...data } : t)))
    setEditing(null)
    showToast('Perubahan berhasil disimpan')
  }

  const handleDelete = (t) => {
    if (editing?.id === t.id) setEditing(null)
    setTransactions((prev) => prev.filter((x) => x.id !== t.id))
    deletedRef.current = [t, ...deletedRef.current.filter((x) => x.id !== t.id)].slice(0, 20)
    showToast(`Transaksi "${t.note || catLabel(t.type, t.category)}" dihapus`, 'danger', {
      label: 'Urungkan',
      onClick: () => {
        clearTimeout(toastTimer.current)
        const last = deletedRef.current.shift()
        if (last) setTransactions((prev) => (prev.some((x) => x.id === last.id) ? prev : [last, ...prev]))
        setToast(null)
        if (deletedRef.current.length) {
          showToast('Transaksi dikembalikan. Ada transaksi terhapus lain.', 'success', {
            label: 'Urungkan lagi',
            onClick: () => handleDeleteUndo(),
          })
        } else {
          showToast('Transaksi dikembalikan')
        }
      },
    })
  }

  function handleDeleteUndo() {
    clearTimeout(toastTimer.current)
    const last = deletedRef.current.shift()
    if (last) setTransactions((prev) => (prev.some((x) => x.id === last.id) ? prev : [last, ...prev]))
    setToast(null)
    if (deletedRef.current.length) {
      showToast('Transaksi dikembalikan. Ada transaksi terhapus lain.', 'success', {
        label: 'Urungkan lagi',
        onClick: () => handleDeleteUndo(),
      })
    } else {
      showToast('Transaksi dikembalikan')
    }
  }

  const handleSaveCategory = (category, isNew) => {
    const labelKey = category.label.trim().toLowerCase()
    const duplicate = (categories[category.type] || []).some(
      (c) => c.id !== category.id && c.label.trim().toLowerCase() === labelKey
    )
    if (duplicate) {
      showToast(`Kategori "${category.label}" sudah ada.`, 'danger')
      return false
    }
    setCategories((prev) => {
      const list = [...(prev[category.type] || [])]
      const idx = list.findIndex((c) => c.id === category.id)
      if (idx >= 0) list[idx] = category
      else list.push(category)
      return { ...prev, [category.type]: list.sort((a, b) => a.label.localeCompare(b.label)) }
    })
    showToast(
      isNew ? `Kategori "${category.label}" berhasil ditambahkan` : `Kategori "${category.label}" diperbarui`
    )
    return true
  }

  const handleDeleteCategory = (category) => {
    if (
      !window.confirm(
        `Hapus kategori "${category.label}"? Transaksi lama dengan kategori ini tetap tersimpan dan ditampilkan sebagai "${category.id}".`
      )
    ) {
      return false
    }
    setCategories((prev) => ({
      ...prev,
      [category.type]: prev[category.type].filter((c) => c.id !== category.id),
    }))
    showToast(`Kategori "${category.label}" dihapus`, 'danger')
    return true
  }

  const handleReset = () => {
    const hadDriveBackup = drive.status === 'connected' || drive.autoSync
    if (!clearAll()) {
      setConfirmReset(false)
      showToast('Gagal menghapus data dari browser. Coba lagi atau periksa pengaturan penyimpanan.', 'danger')
      return
    }
    markSeeded()
    setTransactions([])
    setCategories(defaultCategories())
    setTags([])
    setEditing(null)
    setFilters(DEFAULT_FILTERS)
    setConfirmReset(false)
    if (hadDriveBackup) {
      // Jangan timpa backup di Drive dengan data kosong: putuskan koneksi,
      // biarkan file di Drive tetap utuh agar bisa dipulihkan kapan saja.
      drive.disconnect({ notify: false })
      showToast(
        'Data lokal dihapus. Backup Google Drive tetap tersimpan; koneksi diputuskan.',
        'danger'
      )
      return
    }
    showToast('Semua data telah dihapus', 'danger')
  }

  const handleExportCsv = () => exportCSV(filtered, categories)
  const handleExportPdf = () => exportPDF(filtered, summary, categories)

  const restoreLocalSnapshot = () => {
    let raw = null
    try {
      raw = localStorage.getItem(RESTORE_SNAPSHOT_KEY)
    } catch {
      raw = null
    }
    if (!raw) {
      setHasRestoreSnapshot(false)
      showToast('Tidak ada snapshot restore lokal.', 'danger')
      return
    }
    let parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = null
    }
    const data = parsed?.data && typeof parsed.data === 'object' ? parsed.data : null
    if (!data) {
      showToast('Snapshot restore lokal rusak.', 'danger')
      return
    }
    const restored = applyBackup({ current: { transactions, categories, tags }, incoming: data })
    if (!window.confirm('Pulihkan data lokal dari snapshot sebelum restore Drive terakhir?')) return
    drive.pauseAutoSync()
    const saved = applyRestoredData(restored, { message: 'Snapshot lokal sebelum restore dipulihkan.', skipSnapshot: true })
    if (saved) {
      try {
        localStorage.removeItem(RESTORE_SNAPSHOT_KEY)
      } catch {
        // noop
      }
      setHasRestoreSnapshot(false)
    }
  }

  // Callback stabil agar effect modal tidak dijalankan ulang (dan fokus tidak dicuri)
  // setiap App merender ulang.
  const closeCategories = useCallback(() => setShowCategories(false), [])
  const cancelReset = useCallback(() => setConfirmReset(false), [])

  const backupData = useMemo(
    () => ({ transactions, categories, tags }),
    [transactions, categories, tags]
  )

  const applyRestoredData = (restoredData, { message, undoMessage, skipSnapshot = false } = {}) => {
    const previous = { transactions, categories, tags }
    if (!skipSnapshot) {
      try {
        localStorage.setItem(RESTORE_SNAPSHOT_KEY, JSON.stringify({ savedAt: new Date().toISOString(), data: previous }))
        setHasRestoreSnapshot(true)
      } catch {
        // Snapshot undo bersifat best-effort; restore tetap lanjut karena data baru sudah divalidasi.
      }
    }
    try {
      writeBackupToStorage(restoredData)
    } catch (error) {
      const isQuota = error?.name === 'QuotaExceededError' || error?.code === 22
      showToast(
        isQuota
          ? 'Penyimpanan browser penuh. Restore dibatalkan agar data lama tetap aman.'
          : 'Gagal menyimpan hasil restore ke browser.',
        'danger'
      )
      return false
    }

    setTransactions(restoredData.transactions)
    setCategories(restoredData.categories)
    setTags(restoredData.tags)
    setEditing(null)
    setFilters(DEFAULT_FILTERS)

    if (undoMessage) {
      showToast(message, 'success', {
        label: 'Urungkan',
        onClick: () => {
          drive.pauseAutoSync()
          let stored = true
          try {
            writeBackupToStorage(previous)
          } catch {
            stored = false
          }
          setTransactions(previous.transactions)
          setCategories(previous.categories)
          setTags(previous.tags)
          setToast(null)
          showToast(
            stored
              ? undoMessage
              : 'Restore dibatalkan, tetapi data lama gagal disimpan ke browser. Backup Google Drive tidak diubah.',
            stored ? 'success' : 'danger'
          )
        },
      })
    } else {
      showToast(message)
    }
    return true
  }

  const drive = useDriveBackup({
    data: backupData,
    notify: showToast,
    onRestore: (parsed) => {
      const restored = applyBackup({
        current: { transactions, categories, tags },
        incoming: parsed.backup.data,
      })
      const warnings = parsed.warnings || []
      const warningText = warnings.length ? ` ${warnings.join(' ')}` : ''
      const saved = applyRestoredData(restored, {
        message: `Data dari Google Drive dipulihkan: ${restored.transactions.length} transaksi.${warningText}`,
        undoMessage: 'Restore dibatalkan. Backup di Google Drive tidak diubah.',
      })
      if (!saved) throw new Error('Gagal menulis data hasil restore ke browser.')
      return restored
    },
  })

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b-2 border-cover-2 bg-cover text-paper">
        <div className="mx-auto flex w-full max-w-[1520px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center border border-paper/40 bg-paper/10">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 4h14v16H5zM9 4v16M12 9h4M12 13h4" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight sm:text-[17px]">Budget Tracker</h1>
              <p className="hidden truncate font-mono text-[11px] uppercase tracking-[0.18em] text-paper/60 sm:block">
                Buku kas rumah · data di browser
              </p>
            </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCategories(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-paper/35 px-2.5 py-2 text-sm font-semibold text-paper transition hover:bg-paper/10 sm:px-3"
              title="Kelola kategori & anggaran"
              aria-label="Kelola kategori & anggaran"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h10M4 18h6" />
              </svg>
              <span className="hidden sm:inline">Kategori</span>
            </button>
            <ExportDropdown
              onExportCsv={handleExportCsv}
              onExportPdf={handleExportPdf}
              disabled={filtered.length === 0}
              drive={drive}
              notify={showToast}
              hasRestoreSnapshot={hasRestoreSnapshot}
              onRestoreSnapshot={restoreLocalSnapshot}
            />
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-paper/35 px-2.5 py-2 text-sm font-semibold text-paper transition hover:border-stamp/50 hover:bg-stamp/25 sm:px-3"
              title="Hapus semua data"
              aria-label="Hapus semua data"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1520px] flex-1 px-3 py-4 sm:px-4 sm:py-5 lg:px-6">
        <SummaryCards
          income={summary.income}
          expense={summary.expense}
          balance={summary.income - summary.expense}
          count={filtered.length}
        />

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Slip transaksi */}
          <div ref={formRef} className="scroll-mt-20 lg:col-span-5 xl:col-span-3">
            <TransactionForm
              initial={editing}
              onSubmit={editing ? handleUpdate : handleAdd}
              onCancel={() => setEditing(null)}
              suggestedTags={tags}
              categories={categories}
            />
          </div>

          {/* Buku besar */}
          <div className="min-w-0 space-y-4 lg:col-span-7 xl:col-span-6">
            <FilterBar filters={filters} onChange={setFilters} categories={filterCategories} />
            <TransactionList
              transactions={filtered}
              filterKey={filterKey}
              onEdit={setEditing}
              onDelete={handleDelete}
              categories={categories}
            />
          </div>

          {/* Anggaran bulan ini */}
          <div className="lg:col-span-12 xl:col-span-3">
            <BudgetPanel
              categories={categories}
              transactions={transactions}
              onManage={() => setShowCategories(true)}
              onNotify={showToast}
            />
          </div>
        </div>

        {/* Analisis */}
        <section aria-label="Analisis" className="mt-5">
          <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h2 className="text-sm font-bold tracking-tight text-ink">Analisis</h2>
            <span aria-hidden="true" className="h-px flex-1 bg-rule" />
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">Sesuai filter aktif</span>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className={`${PANEL} p-3 sm:p-4 xl:col-span-2`}>
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-rule pb-2">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                  Pengeluaran per kategori
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">filter aktif</span>
              </div>
              {doughnutData.length ? (
                <ExpenseDoughnut data={doughnutData} />
              ) : (
                <ChartEmpty message="Tidak ada data pengeluaran pada filter ini." />
              )}
            </div>

            <div className={`${PANEL} p-3 sm:p-4`}>
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-rule pb-2">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                  Distribusi pengeluaran
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">filter aktif</span>
              </div>
              {doughnutData.length ? <ExpenseBar data={doughnutData} /> : <ChartEmpty message="Tidak ada data." />}
            </div>

            <div className={`${PANEL} p-3 sm:p-4`}>
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-rule pb-2">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                  Pemasukan vs pengeluaran
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">filter aktif</span>
              </div>
              {monthly.labels.length ? (
                <MonthlyBar labels={monthly.labels} income={monthly.income} expense={monthly.expense} />
              ) : (
                <ChartEmpty message="Tidak ada data." />
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule bg-sheet">
        <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-1 px-3 py-4 font-mono text-[11px] uppercase tracking-[0.06em] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-4 lg:px-6">
          <p className="text-balance">Budget Tracker · React · Tailwind · Chart.js · Motion</p>
          <p className="text-balance text-ink-2">Data di browser · backup pribadi Google Drive</p>
        </div>
      </footer>

      {/* Toast notifikasi */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex justify-center sm:justify-end sm:pr-6"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`pointer-events-auto flex w-full max-w-md items-center gap-2.5 border px-3.5 py-3 shadow-[0_10px_24px_-8px_rgba(14,59,49,0.35)] ${
                toast.type === 'danger'
                  ? 'border-stamp-2 bg-stamp text-paper'
                  : 'border-cover bg-sheet text-ink'
              }`}
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center border ${
                  toast.type === 'danger'
                    ? 'border-paper/40 bg-paper/10 text-paper'
                    : 'border-credit/40 bg-credit/5 text-credit'
                }`}
              >
                {toast.type === 'danger' ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
                  </svg>
                )}
              </span>
              <p className="min-w-0 flex-1 text-sm font-medium">{toast.message}</p>
              {toast.action && (
                <button
                  type="button"
                  onClick={toast.action.onClick}
                  className={`shrink-0 cursor-pointer border px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition ${
                    toast.type === 'danger'
                      ? 'border-paper/50 bg-paper/15 text-paper hover:bg-paper/25'
                      : 'border-cover bg-cover text-paper hover:bg-cover-2'
                  }`}
                >
                  {toast.action.label}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showCategories && (
        <CategoryManager
          categories={categories}
          onSave={handleSaveCategory}
          onDelete={handleDeleteCategory}
          onClose={closeCategories}
        />
      )}

      <AnimatePresence>
        {confirmReset && (
          <ConfirmDialog
            open
            title="Hapus semua data?"
            message={
              drive.status === 'connected' || drive.autoSync
                ? 'Semua transaksi, kategori tambahan, dan anggaran akan dihapus dari browser ini. Backup di Google Drive tetap tersimpan dan koneksi akan diputuskan, jadi kamu masih bisa memulihkannya nanti. Tindakan ini tidak bisa dibatalkan.'
                : 'Semua transaksi, kategori tambahan, dan anggaran akan dihapus permanen dari browser ini. Tindakan ini tidak bisa dibatalkan.'
            }
            confirmLabel="Ya, hapus semua"
            cancelLabel="Batal"
            onConfirm={handleReset}
            onCancel={cancelReset}
          />
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  )
}
