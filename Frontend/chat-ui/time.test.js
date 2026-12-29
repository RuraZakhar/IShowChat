import test from 'node:test'
import assert from 'node:assert/strict'
import { messageTime } from './src/features/chat/model/time.ts'

test('UTC history, SignalR and explicit offsets display the same local minute', () => {
  const time = messageTime('2026-12-28T23:04:00.1234567')
  assert.deepEqual(time, messageTime('2026-12-28T23:04:00.123Z'))
  assert.deepEqual(time, messageTime('2026-12-29T01:04:00.123+02:00'))
  const local = new Date('2026-12-28T23:04:00Z')
  assert.equal(time.label, [local.getHours(), local.getMinutes()].map(n => String(n).padStart(2, '0')).join(':'))
})

test('missing or invalid times stay hidden', () => {
  assert.equal(messageTime(), null)
  assert.equal(messageTime('invalid'), null)
})
