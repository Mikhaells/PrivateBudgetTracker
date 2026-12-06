import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'

function formatDriveTime(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString('id-ID')
}

const sectionLabel =
  'border-b border-rule bg-sheet-2 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted'

export default function ExportDropdown({ onExportCsv, onExportPdf, disabled, drive, notify, hasRestoreSnapshot, onRestoreSnapshot }) {
  const [open, setOpen] = useState(false)
  const [busyAction, setBusyAction] = useState('')
  const ref = useRef(null)

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const run = async (key, fn, errorMessage) => {
    if (typeof fn !== 'function') return
    setBusyAction(key)
    try {
      await fn()
      setOpen(false)
    } catch (error) {
      notify?.(error?.message || errorMessage || 'Ekspor gagal.', 'danger')
    } finally {
      setBusyAction('')
    }
  }

  const driveLabel = () => {
    if (!drive?.configured) return { text: 'Google Drive (belum disiapkan)', disabled: true }
    if (drive.busy && drive.status !== 'needs-choice') return { text: 'Memproses...', disabled: true }
    if (drive.status === 'needs-choice') return { text: 'Perbedaan file di Drive', disabled: false, accent: true }
    if (drive.status === 'connected') return { text: 'Google Drive: Terhubung', disabled: false }
    if (drive.status === 'connecting') return { text: 'Menghubungkan...', disabled: true }
    if (drive.status === 'reconnecting') return { text: 'Menyambung ulang...', disabled: true }
    if (drive.status === 'error') return { text: 'Google Drive: Coba ulang', disabled: false }
    return { text: 'Hubungkan Google Drive', disabled: false }
  }

  const driveAction = () => {
    if (!drive?.configured || drive.busy) return
    if (drive.status === 'needs-choice') return
    if (drive.status === 'connected') {
      drive.syncNow?.()
      setOpen(false)
      return
    }
    drive.connect?.()
    setOpen(false)
  }

  const dLabel = driveLabel()
  const lastSync = formatDriveTime(drive?.lastSync)
  const remoteTime = formatDriveTime(drive?.remote?.modifiedTime)

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Export & backup Google Drive"
        className="inline-flex cursor-pointer items-center gap-1.5 border border-paper/35 bg-paper/10 px-2.5 py-2 text-sm font-semibold text-paper transition hover:bg-paper/20 sm:px-3"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
        <span className="hidden sm:inline">Export / Backup</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-3 w-3 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : undefined }}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden border border-cover bg-sheet shadow-[0_14px_30px_-10px_rgba(14,59,49,0.32)]"
          >
            <p className={sectionLabel}>Export data terfilter</p>
            {[
              {
                key: 'csv',
                onClick: () => run('csv', onExportCsv, 'CSV gagal dibuat.'),
                iconCls: 'border-credit/40 bg-credit/5 text-credit',
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 17H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3M9 13l-4-4h8" />
                  </svg>
                ),
                title: busyAction === 'csv' ? 'Menyiapkan CSV...' : 'CSV',
                sub: 'Buka di Excel / Sheets',
              },
              {
                key: 'pdf',
                onClick: () => run('pdf', onExportPdf, 'PDF gagal dibuat. Periksa koneksi lalu coba lagi.'),
                iconCls: 'border-stamp/40 bg-stamp/5 text-stamp',
                icon: (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10m-9-4h8a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H9a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3z" />
                  </svg>
                ),
                title: busyAction === 'pdf' ? 'Menyiapkan PDF...' : 'PDF',
                sub: 'Laporan + ringkasan',
              },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                disabled={disabled || Boolean(busyAction)}
                className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-ink transition hover:bg-sheet-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className={`grid h-7 w-7 shrink-0 place-items-center border ${item.iconCls}`}>{item.icon}</span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold">{item.title}</span>
                  <span className="block font-mono text-[11px] text-muted">{item.sub}</span>
                </span>
              </button>
            ))}

            <div className="border-t border-rule">
              <p className={sectionLabel}>Google Drive (appDataFolder)</p>
              <button
                type="button"
                onClick={driveAction}
                disabled={dLabel.disabled}
                className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition ${
                  dLabel.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-sheet-2'
                } ${dLabel.accent ? 'text-warn' : 'text-ink'}`}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center border border-rule bg-sheet-2 text-cover">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 18a4 4 0 0 1 .88-7.903A5 5 0 1 1 15.9 6L16 6a5 5 0 0 1 1 9.9M9 15l3-3m0 0 3 3m-3-3v12" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                    {dLabel.text}
                    {drive?.status === 'connected' && <span className="h-1.5 w-1.5 bg-credit" aria-hidden="true" />}
                  </span>
                  <span className="block truncate font-mono text-[11px] text-muted">
                    {!drive?.configured
                      ? 'Tambahkan VITE_GOOGLE_CLIENT_ID'
                      : drive.status === 'connected'
                        ? `Terakhir sync: ${lastSync || '-'}`
                        : drive.status === 'needs-choice'
                          ? `Ada file di Drive: ${remoteTime || 'waktu tidak diketahui'}`
                          : 'File disimpan tersembunyi di Drive'}
                  </span>
                </span>
              </button>

              {drive?.status === 'needs-choice' && (
                <div className="px-3 pb-2.5">
                  <p className="mb-2 border border-warn/40 bg-warn/5 px-2 py-1.5 font-mono text-[11px] leading-relaxed text-warn">
                    Backup di Drive <strong>tidak akan ditimpa</strong> sampai kamu memilih salah satu.
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        drive.keepLocal?.()
                        setOpen(false)
                      }}
                      disabled={drive.busy}
                      className="flex-1 cursor-pointer border border-rule bg-sheet px-2 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink transition hover:border-cover hover:text-cover disabled:opacity-50"
                    >
                      Simpan versi ini
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Ganti data lokal dengan isi backup di Google Drive? Data lokal saat ini akan disimpan sementara untuk Urungkan.')) {
                          drive.restoreFromRemote?.()
                          setOpen(false)
                        }
                      }}
                      disabled={drive.busy}
                      className="flex-1 cursor-pointer bg-cover px-2 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-paper transition hover:bg-cover-2 disabled:opacity-50"
                    >
                      Pulihkan dari Drive
                    </button>
                  </div>
                </div>
              )}

              {drive?.status === 'connected' && (
                <div className="px-3 pb-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      drive.disconnect?.()
                      setOpen(false)
                    }}
                    disabled={drive.busy}
                    className="w-full cursor-pointer text-left font-mono text-[11px] uppercase tracking-[0.06em] text-muted transition hover:text-stamp disabled:opacity-50"
                  >
                    Putuskan koneksi Google Drive
                  </button>
                </div>
              )}

              {hasRestoreSnapshot && (
                <div className="border-t border-rule px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreSnapshot?.()
                      setOpen(false)
                    }}
                    className="w-full cursor-pointer text-left font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-cover transition hover:text-cover-2"
                  >
                    Pulihkan snapshot lokal
                  </button>
                  <p className="mt-1 font-mono text-[11px] leading-relaxed text-muted">
                    Cadangan dari data sebelum restore Drive terakhir.
                  </p>
                </div>
              )}

              {!drive?.configured && (
                <div className="mx-3 mb-2.5 border border-rule bg-sheet-2 p-2.5 font-mono text-[11px] leading-relaxed text-muted">
                  <p className="font-bold text-ink">Cara mengaktifkan:</p>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                    <li>Buat OAuth Client ID (Web) di Google Cloud Console.</li>
                    <li>
                      Tambahkan origin <code className="text-ink">http://localhost:5173</code> dan{' '}
                      <code className="text-ink">https://mikhaells.github.io</code>.
                    </li>
                    <li>
                      Isi <code className="text-ink">VITE_GOOGLE_CLIENT_ID</code> di <code className="text-ink">.env</code>,
                      lalu build ulang.
                    </li>
                  </ol>
                  <p className="mt-1">Panduan lengkap ada di README.</p>
                </div>
              )}

              {drive?.error && <p className="px-3 pb-2.5 font-mono text-[11px] leading-relaxed text-stamp">{drive.error}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
