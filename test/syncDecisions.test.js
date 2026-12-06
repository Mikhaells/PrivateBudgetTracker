import assert from 'node:assert/strict'
import test from 'node:test'
import { remoteChangedSinceSync } from '../src/lib/driveSync.js'
import { amountFromInput, formatAmountInput } from '../src/lib/format.js'

test('remoteChangedSinceSync mendeteksi file Drive lebih baru / berbeda', () => {
  assert.equal(
    remoteChangedSinceSync({
      remoteFileId: 'a',
      knownFileId: 'a',
      remoteModifiedTime: '2026-01-01T00:00:10.000Z',
      knownModifiedTime: '2026-01-01T00:00:00.000Z',
    }),
    true
  )
  assert.equal(
    remoteChangedSinceSync({
      remoteFileId: 'a',
      knownFileId: 'a',
      remoteModifiedTime: '2026-01-01T00:00:00.500Z',
      knownModifiedTime: '2026-01-01T00:00:00.000Z',
    }),
    false
  )
  assert.equal(
    remoteChangedSinceSync({
      remoteFileId: 'b',
      knownFileId: 'a',
      remoteModifiedTime: '2026-01-01T00:00:00.000Z',
      knownModifiedTime: '2026-01-01T00:00:00.000Z',
    }),
    true
  )
})

test('amountFromInput membatasi 12 digit agar presisi tetap aman', () => {
  assert.equal(amountFromInput('123456789012'), 123456789012)
  assert.equal(Number.isNaN(amountFromInput('1234567890123')), true)
  assert.equal(amountFromInput('00012'), 12)
  assert.equal(formatAmountInput('1234567890123456'), '123.456.789.012')
})
