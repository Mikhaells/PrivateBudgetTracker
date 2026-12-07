import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AUTO_RETRY_DELAY,
  AUTO_SYNC_DELAY,
  autoSyncDelay,
  scheduleAutoSync,
} from '../src/lib/autoSync.js'

const flush = () => new Promise((resolve) => setImmediate(resolve))

test('autoSyncDelay memakai 4 detik normal dan 30 detik setelah gagal', () => {
  assert.equal(autoSyncDelay('connected'), AUTO_SYNC_DELAY)
  assert.equal(autoSyncDelay('error'), AUTO_RETRY_DELAY)
})

test('scheduleAutoSync tidak menjadwalkan bila data tidak berubah', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let runs = 0
  const cancel = scheduleAutoSync({
    status: 'connected',
    changed: false,
    run: () => {
      runs += 1
    },
  })
  t.mock.timers.tick(AUTO_RETRY_DELAY * 2)
  cancel()
  assert.equal(runs, 0)
})

test('scheduleAutoSync mencoba lagi 30 detik setelah status error', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let runs = 0
  scheduleAutoSync({
    status: 'error',
    changed: true,
    run: () => {
      runs += 1
    },
  })

  t.mock.timers.tick(AUTO_RETRY_DELAY - 1)
  await flush()
  assert.equal(runs, 0)

  t.mock.timers.tick(1)
  await flush()
  assert.equal(runs, 1)
})

test('kegagalan memanggil onError dan percobaan berikutnya bisa sukses', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let attempts = 0
  let errors = 0
  const run = async () => {
    attempts += 1
    if (attempts < 3) throw new Error('offline')
  }
  const retry = () =>
    scheduleAutoSync({
      status: 'error',
      changed: true,
      run,
      onError: () => {
        errors += 1
        if (attempts < 3) retry()
      },
    })

  retry()
  t.mock.timers.tick(AUTO_RETRY_DELAY)
  await flush()
  t.mock.timers.tick(AUTO_RETRY_DELAY)
  await flush()
  t.mock.timers.tick(AUTO_RETRY_DELAY)
  await flush()

  assert.equal(attempts, 3)
  assert.equal(errors, 2)
})
