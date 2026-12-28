import { setImmediate as flush } from 'node:timers/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createChatSession } from './src/features/chat/services/chatSession.ts'

const identity = { UserName: 'test', Room: 'room' }

function setup(t, failures) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(console, 'warn', () => {})
  const hubs = []
  const states = []
  const session = createChatSession(active => {
    const fail = failures[hubs.length]
    const hub = {
      active,
      onclose(fn) { this.close = fn },
      async start() {
        if (fail === 'start') throw Error('cold')
        if (fail === 'hang') return new Promise(() => {})
      },
      async invoke(method, data) {
        this.call = [method, data]
        if (fail === 'join') throw Error('database unavailable')
      },
      async stop() { this.stopped = true },
    }
    hubs.push(hub)
    return hub
  }, identity, state => states.push(state), {timeout: 30, delays: [5]})
  session.start()
  return {session, hubs, states}
}


for (const failure of ['start', 'join', 'hang']) {
  test('recovers from ' + failure, async t => {
    const {hubs, states} = setup(t, [failure])
    await flush()
    if (failure === 'hang') t.mock.timers.tick(30)
    t.mock.timers.tick(5)
    await flush()
    assert.equal(hubs[0].active(), false)
    assert.equal(hubs[0].stopped, true)
    assert.deepEqual(hubs[1].call, ['JoinRoom', identity])
    assert.equal(states.at(-1), 'ready')
  })
}

test('transport loss rejoins once and logout cancels recovery', async t => {
  const {hubs, session, states} = setup(t, [])
  await flush()
  hubs[0].close()
  t.mock.timers.tick(1)
  await flush()
  assert.deepEqual(hubs[1].call, ['JoinRoom', identity])
  assert.equal(states.at(-1), 'ready')
  hubs[1].close()
  session.stop()
  t.mock.timers.tick(100)
  assert.equal(hubs.length, 2)
})

test('bounded retries allow a manual restart', async t => {
  const {session, states} = setup(t, ['start', 'start'])
  await flush()
  t.mock.timers.tick(5)
  await flush()
  assert.equal(states.at(-1), 'failed')
  session.start()
  await flush()
  assert.equal(states.at(-1), 'ready')
})
