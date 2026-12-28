import { useEffect, useRef, useState } from 'react'
import { buildChatHub, warmUpChat } from '../services/chatHub'
import { createChatSession } from '../services/chatSession'

const idle = { status: '', attempt: 0, inRoom: false, hub: null }

export function useSignalR() {
  const session = useRef(null)
  const [state, setState] = useState(idle)

  useEffect(warmUpChat, [])
  useEffect(() => () => {
    session.current?.stop()
    session.current = null
  }, [])

  function connect(identity, handlers) {
    if (session.current) return
    session.current = createChatSession(
      isActive => buildChatHub(isActive, handlers),
      identity,
      (status, attempt, hub) => setState(previous => ({
        status, attempt, hub,
        // Keep the composer mounted during reconnect so drafts survive.
        inRoom: previous.inRoom || status === 'ready',
      })),
    )
    session.current.start()
  }

  function disconnect() {
    session.current?.stop()
    session.current = null
    setState(idle)
  }

  async function invoke(method, ...args) {
    if (!state.hub) return false
    try {
      await state.hub.invoke(method, ...args)
      return true
    } catch (error) {
      console.warn(error)
      return false
    }
  }

  const { status, attempt, inRoom } = state
  return { status, attempt, inRoom, connect, disconnect, invoke, retry: () => session.current?.start() }
}
