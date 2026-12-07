// Penjadwalan unggahan otomatis dipisahkan agar bisa diuji tanpa React/DOM.
export const AUTO_SYNC_DELAY = 4000
export const AUTO_RETRY_DELAY = 30000

export function autoSyncDelay(status) {
  return status === 'error' ? AUTO_RETRY_DELAY : AUTO_SYNC_DELAY
}

export function scheduleAutoSync({
  status,
  changed,
  run,
  onError,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
}) {
  if (!changed || (status !== 'connected' && status !== 'error')) return () => {}

  const timer = setTimeoutFn(() => {
    Promise.resolve()
      .then(run)
      .catch((error) => onError?.(error))
  }, autoSyncDelay(status))
  return () => clearTimeoutFn(timer)
}
