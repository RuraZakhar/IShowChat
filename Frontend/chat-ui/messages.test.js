import test from 'node:test'
import assert from 'node:assert/strict'
import { messagesReducer, emptyTimeline } from './src/features/chat/model/messages.ts'

const item = { id: 14, userName: 'Alex', message: 'Hi', revision: 0, isRead: false, reactions: [] }

test('history retains server IDs and read flags, even if a live event arrived first', () => {
  const live = messagesReducer(emptyTimeline, { type: 'received', item })
  const state = messagesReducer(live, { type: 'history', history: [item] })
  assert.deepEqual(state.order, [14])
  assert.equal(state.items[14].isRead, false)
})

test('newer versions win over stale edits or delayed history', () => {
  const latest = { ...item, revision: 2, isRead: true, reactions: [{ type: '👍' }] }
  const changed = messagesReducer(emptyTimeline, { type: 'changed', item: latest })
  const state = messagesReducer(changed, { type: 'history', history: [item] })
  assert.equal(state.items[14], latest)
  assert.deepEqual(messagesReducer(state, { type: 'clear' }), emptyTimeline)
})

test('searching for older messages does not insert them in the live timeline', () => {
  const state = messagesReducer(emptyTimeline, { type: 'cache', items: [item] })
  assert.deepEqual(state.order, [])
  assert.equal(state.items[14], item)
})
