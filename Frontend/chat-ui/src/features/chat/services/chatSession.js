// One retry loop covers negotiation, room entry and later transport loss.
export function createChatSession(build, identity, report, {
  timeout = 30000, delays = [1000, 3000, 6000, 10000, 15000],
} = {}) {
  let active
  let timer
  let stopped = false

  function discard() {
    clearTimeout(timer)
    const previous = active
    active = null
    if (previous) previous.stop().catch(console.warn)
  }

  function attempt(index) {
    const hub = build(() => active === hub)
    active = hub
    let joined = false

    function failed(error) {
      if (active !== hub) return
      discard()
      const next = joined ? 0 : index + 1
      if (next > delays.length) {
        report('failed')
        return
      }
      console.warn('Chat disconnected', error)
      report('retrying', next + 1)
      timer = setTimeout(() => attempt(next), joined ? 0 : delays[index])
    }

    hub.onclose(failed)
    report('connecting', index + 1)
    timer = setTimeout(() => failed(new Error('Connection timed out')), timeout)
    hub.start().then(async () => {
      if (active !== hub) return
      report('joining', index + 1)
      await hub.invoke('JoinRoom', identity)
      if (active !== hub) return
      clearTimeout(timer)
      joined = true
      report('ready', index + 1, hub)
    }).catch(failed)
  }

  return {
    start() {
      if (stopped || active) return
      clearTimeout(timer)
      attempt(0)
    },
    stop() {
      stopped = true
      discard()
    },
  }
}
