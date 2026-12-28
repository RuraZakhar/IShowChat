import test from 'node:test'
import assert from 'node:assert/strict'
import { messagesReducer } from './src/features/chat/model/messages.js'

const history = [{ id: 14, userName: 'Alex', message: 'Hi', sentiment: 'positive', timestamp: 123 }]

test('history replaces old room messages and uses the string IDs expected by SignalR', () => {
  const items = messagesReducer([{ id: 'old' }], { type: 'history', history })
  assert.deepEqual(items, [{
    id: '14', user: 'Alex', message: 'Hi', sentiment: 'positive', timestamp: 123,
    reactions: [], isRead: true,
  }])
})

test('read and reaction events update only their target without mutating history', () => {
  const original = messagesReducer([], { type: 'history', history })
  const added = messagesReducer(original, { type: 'received', message: { id: '15', message: 'Hi!' } })
  const reaction = { user: 'Ali', type: '👍' }
  const reacted = messagesReducer(added, { type: 'reaction', id: '14', reaction })
  const read = messagesReducer(reacted, { type: 'read', id: '15' })
  assert.deepEqual(original[0].reactions, [])
  assert.deepEqual(read[0].reactions, [reaction])
  assert.equal(read[1].isRead, true)
  assert.equal(added[1].isRead, false)
  assert.equal(read[0], reacted[0])
  assert.deepEqual(messagesReducer(read, { type: 'clear' }), [])
})
