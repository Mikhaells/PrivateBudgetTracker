import { useCallback, useEffect, useRef, useState } from 'react'
import { AUTO_RETRY_DELAY, scheduleAutoSync } from './autoSync.js'
import { buildBackup, dataHash, parseBackupText } from './backup.js'
import { createUploadQueue } from './uploadQueue.js'
import { remoteChangedSinceSync } from './driveSync.js'
import {
  clearDriveState,
  downloadBackupFile,
  findBackupFile,
  isDriveConfigured,
  loadDriveState,
  requestDriveToken,
  revokeDriveToken,
  saveDriveState,
  uploadBackupFile,
} from './drive'

export function useDriveBackup({ data, onRestore, notify }) {
  const configured = isDriveConfigured()
  const [saved] = useState(() => (typeof localStorage !== 'undefined' ? loadDriveState() : null))

  const [status, setStatus] = useState(() => {
    if (!configured) return 'unconfigured'
    return saved?.autoSync ? 'reconnecting' : 'idle'
  })
  const [remote, setRemote] = useState(() =>
    saved?.fileId ? { id: saved.fileId, modifiedTime: saved.remoteModifiedTime || null } : null
  )
  const [lastSync, setLastSync] = useState(saved?.lastSync || null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [autoSync, setAutoSync] = useState(Boolean(saved?.autoSync))
  const [retryTick, setRetryTick] = useState(0)

  const dataRef = useRef(data)
  const onRestoreRef = useRef(onRestore)
  const notifyRef = useRef(notify)
  const lastUploadedRef = useRef(saved?.dataHash || null)
  const remoteRef = useRef(remote)
  const initializedRef = useRef(false)
  const enqueueUploadRef = useRef(createUploadQueue())
  const connectionRef = useRef(0)
  const silentNoticeRef = useRef(false)

  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    onRestoreRef.current = onRestore
    notifyRef.current = notify
  })

  useEffect(() => {
    remoteRef.current = remote
  }, [remote])

  const uploadNow = useCallback(({ silent = false, force = false } = {}) => {
    const generation = connectionRef.current
    return enqueueUploadRef.current(async () => {
      if (generation !== connectionRef.current) return null

      try {
        const state = loadDriveState() || {}
        const payload = buildBackup(dataRef.current)
        // Catat hash payload yang benar-benar diunggah, bukan data saat ini:
        // data bisa berubah selama request berjalan.
        const uploadedHash = dataHash(payload.data)

        // Cek dulu apakah file di Drive berubah sejak sync terakhir (mis. device lain).
        // shortcut: pakai modifiedTime (bukan merge konten), konflik besar diarahkan ke pilihan manual.
        if (!force && state.fileId) {
          const latest = await findBackupFile()
          if (generation !== connectionRef.current) return null
          if (
            remoteChangedSinceSync({
              remoteModifiedTime: latest?.modifiedTime,
              knownModifiedTime: state.remoteModifiedTime,
              remoteFileId: latest?.id,
              knownFileId: state.fileId,
            })
          ) {
            saveDriveState({ ...state, fileId: latest.id, remoteModifiedTime: latest.modifiedTime, autoSync: false })
            setRemote({ id: latest.id, name: latest.name, modifiedTime: latest.modifiedTime })
            setAutoSync(false)
            setStatus('needs-choice')
            setError('Ada perubahan lebih baru di Google Drive. Pilih data yang akan dipakai.')
            notifyRef.current?.(
              'Ada versi baru di Google Drive. Backup otomatis dijeda; buka Export / Backup untuk memilih data.',
              'danger'
            )
            return null
          }
        }

        let meta
        try {
          meta = await uploadBackupFile(payload, state.fileId)
        } catch (uploadError) {
          // File bisa saja dihapus dari Drive. Cari ulang, lalu buat baru bila perlu.
          if (uploadError.status === 404) {
            const existing = await findBackupFile()
            meta = await uploadBackupFile(payload, existing?.id)
          } else {
            throw uploadError
          }
        }

        // Jangan hidupkan kembali koneksi yang sudah diputus saat upload berjalan.
        if (generation !== connectionRef.current) return null

        const syncedAt = meta.modifiedTime || new Date().toISOString()
        saveDriveState({
          fileId: meta.id,
          remoteModifiedTime: meta.modifiedTime || syncedAt,
          lastSync: syncedAt,
          autoSync: true,
          dataHash: uploadedHash,
        })
        lastUploadedRef.current = uploadedHash
        setRemote({ id: meta.id, name: meta.name, modifiedTime: meta.modifiedTime || syncedAt })
        setLastSync(syncedAt)
        setAutoSync(true)
        setStatus('connected')
        setError(null)

        if (!silent) {
          notifyRef.current?.(
            `Backup ke Google Drive selesai (${payload.counts.transactions} transaksi).`
          )
        }
        return meta
      } catch (uploadError) {
        // Kegagalan dari sesi yang sudah diputus tidak boleh mengubah status baru.
        if (generation !== connectionRef.current) return null
        throw uploadError
      }
    })
  }, [])

  const connect = useCallback(
    async ({ silent = false } = {}) => {
      if (!configured) {
        setStatus('unconfigured')
        return false
      }

      const generation = connectionRef.current
      setBusy(true)
      setError(null)
      if (!silent) setStatus('connecting')

      try {
        await requestDriveToken({ prompt: silent ? 'none' : 'select_account' })
        const file = await findBackupFile()
        if (generation !== connectionRef.current) return false
        silentNoticeRef.current = false
        const state = loadDriveState() || {}

        if (!file) {
          const uploaded = await uploadNow({ silent: true })
          if (!uploaded || generation !== connectionRef.current) return false
          setStatus('connected')
          if (!silent) notifyRef.current?.('Google Drive terhubung. Backup otomatis aktif.')
          return true
        }

        saveDriveState({
          ...state,
          fileId: file.id,
          remoteModifiedTime: file.modifiedTime,
          autoSync: silent ? state.autoSync : false,
        })
        setRemote(file)

        if (!silent) {
          setStatus('needs-choice')
          return true
        }

        const remoteTime = Date.parse(file.modifiedTime || '') || 0
        const localSyncTime = Date.parse(state.lastSync || '') || 0
        const localChanged = Boolean(state.dataHash) && dataHash(dataRef.current) !== state.dataHash
        if (remoteTime > localSyncTime + 1000) {
          // Drive berubah sejak sync terakhir (kemungkinan dari device lain).
          saveDriveState({ ...state, fileId: file.id, remoteModifiedTime: file.modifiedTime, autoSync: false })
          setAutoSync(false)
          setStatus('needs-choice')
          if (localChanged) setError('Ada perubahan lokal dan perubahan baru di Google Drive. Pilih data yang akan dipakai.')
          notifyRef.current?.(
            'Ada versi baru di Google Drive. Backup otomatis dijeda; buka Export / Backup untuk memilih data.',
            'danger'
          )
        } else {
          setAutoSync(true)
          setStatus('connected')
        }
        return true
      } catch (connectError) {
        if (generation !== connectionRef.current) return false
        setError(connectError.message)
        setStatus(silent ? 'idle' : 'error')
        if (silent) {
          setRetryTick((tick) => tick + 1)
          if (!silentNoticeRef.current) {
            silentNoticeRef.current = true
            notifyRef.current?.(`Backup Google Drive belum tersambung: ${connectError.message}`, 'danger')
          }
        }
        return false
      } finally {
        if (generation === connectionRef.current) setBusy(false)
      }
    },
    [configured, uploadNow]
  )

  // Coba sambung ulang otomatis saat halaman dibuka (butuh sesi Google aktif).
  useEffect(() => {
    if (!configured || initializedRef.current) return
    initializedRef.current = true
    const state = loadDriveState()
    if (!state?.autoSync) return
    connect({ silent: true })
  }, [configured, connect])

  // Bila sambung ulang senyap gagal (mis. jaringan putus), coba lagi berkala.
  useEffect(() => {
    if (!configured || !autoSync || status !== 'idle') return undefined
    const generation = connectionRef.current
    const timer = setTimeout(() => {
      if (generation === connectionRef.current) connect({ silent: true })
    }, AUTO_RETRY_DELAY)
    return () => clearTimeout(timer)
  }, [configured, autoSync, status, connect, retryTick])

  const syncNow = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const uploaded = await uploadNow()
      if (uploaded === null && status === 'needs-choice') return false
      return Boolean(uploaded)
    } catch (uploadError) {
      setError(uploadError.message)
      setStatus('error')
      return false
    } finally {
      setBusy(false)
    }
  }, [uploadNow, status])

  const keepLocal = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const uploaded = await uploadNow({ force: true })
      return Boolean(uploaded)
    } catch (uploadError) {
      setError(uploadError.message)
      setStatus('error')
      return false
    } finally {
      setBusy(false)
    }
  }, [uploadNow])

  const restoreFromRemote = useCallback(async () => {
    const file = remoteRef.current
    if (!file?.id) return false
    setBusy(true)
    setError(null)
    try {
      const text = await downloadBackupFile(file.id)
      const parsed = parseBackupText(text)
      if (!parsed.ok) throw new Error(parsed.error)

      const restoredData = await onRestoreRef.current?.(parsed)

      const syncedAt = file.modifiedTime || new Date().toISOString()
      const restoredHash = dataHash(restoredData || parsed.backup.data)
      saveDriveState({
        fileId: file.id,
        remoteModifiedTime: file.modifiedTime || syncedAt,
        lastSync: syncedAt,
        autoSync: true,
        dataHash: restoredHash,
      })
      lastUploadedRef.current = restoredHash
      setRemote(file)
      setLastSync(syncedAt)
      setAutoSync(true)
      setStatus('connected')
      setError(null)
      return true
    } catch (restoreError) {
      setError(restoreError.message)
      setStatus('error')
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  // Hentikan auto-sync tanpa memutus Drive. Dipakai saat restore diurungkan:
  // file Drive yang baru dipulihkan tidak boleh langsung ditimpa data lama.
  const pauseAutoSync = useCallback(() => {
    if (!remoteRef.current) return
    const state = loadDriveState() || {}
    saveDriveState({ ...state, autoSync: false })
    setAutoSync(false)
    setStatus('needs-choice')
  }, [])

  const disconnect = useCallback(async ({ notify = true } = {}) => {
    // Putuskan dan hapus state lebih dulu; revoke Google boleh selesai belakangan.
    // Dengan begitu menutup tab saat revoke berjalan tidak meninggalkan state
    // yang bisa memicu unggahan backup kosong pada peluncuran berikutnya.
    connectionRef.current += 1
    setBusy(true)
    clearDriveState()
    setAutoSync(false)
    setRemote(null)
    setLastSync(null)
    setError(null)
    setStatus(configured ? 'idle' : 'unconfigured')
    try {
      await revokeDriveToken()
    } catch {
      // Koneksi lokal sudah diputus meskipun revoke gagal.
    } finally {
      setBusy(false)
    }
    if (notify) notifyRef.current?.('Google Drive diputuskan. Backup otomatis dimatikan.')
  }, [configured])

  // Sinkron otomatis: unggah 4 detik setelah data berubah; coba lagi 30 detik setelah gagal.
  useEffect(() => {
    if (!autoSync) return undefined
    const generation = connectionRef.current
    return scheduleAutoSync({
      status,
      changed: dataHash(data) !== lastUploadedRef.current,
      run: () => {
        // Timer lama tidak boleh berjalan setelah disconnect/reconnect.
        if (generation !== connectionRef.current) return
        if (dataHash(data) === lastUploadedRef.current) return
        return uploadNow({ silent: true })
      },
      onError: (syncError) => {
        if (generation !== connectionRef.current) return
        setError(syncError.message)
        setStatus('error')
        // Naikkan tick agar error yang berulang tetap menjadwalkan percobaan baru.
        setRetryTick((tick) => tick + 1)
        notifyRef.current?.(`Backup otomatis gagal: ${syncError.message}`, 'danger')
      },
    })
  }, [autoSync, status, data, uploadNow, retryTick])

  return {
    configured,
    status,
    busy,
    error,
    remote,
    lastSync,
    autoSync,
    connect,
    keepLocal,
    syncNow,
    restoreFromRemote,
    pauseAutoSync,
    disconnect,
  }
}
