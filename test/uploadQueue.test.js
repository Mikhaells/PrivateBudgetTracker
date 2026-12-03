import assert from 'node:assert/strict'
import test from 'node:test'
import { createUploadQueue } from '../src/lib/uploadQueue.js'

test('createUploadQueue menjalankan tugas berurutan', async () => {
  const enqueue = createUploadQueue()
  const events = []
  let release

  const first = enqueue(async () => {
    await new Promise((resolve) => {
      release = resolve
    })
    events.push('first')
  })
  const second = enqueue(async () => {
    events.push('second')
  })

  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.deepEqual(events, [])
  release()
  await Promise.all([first, second])
  assert.deepEqual(events, ['first', 'second'])
})

test('createUploadQueue melanjutkan antrean setelah tugas gagal', async () => {
  const enqueue = createUploadQueue()
  const events = []

  const failed = enqueue(async () => {
    events.push('first')
    throw new Error('gagal')
  })
  const second = enqueue(async () => {
    events.push('second')
  })

  await assert.rejects(failed, /gagal/)
  await second
  assert.deepEqual(events, ['first', 'second'])
})
