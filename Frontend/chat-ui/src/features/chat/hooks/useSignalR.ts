import type { HubConnection } from '@microsoft/signalr'
import type { ChatCommands, ChatHandlers, JoinRequest } from '../services/contracts'
import type { ConnectionStatus } from '../model/types'
import { useEffect, useRef, useState } from 'react'
import { buildChatHub, warmUpChat } from '../services/chatHub'
import { createChatSession } from '../services/chatSession'

interface ConnectionState {
  status: ConnectionStatus
  attempt: number
  inRoom: boolean
  hub?: HubConnection
}

const idle: ConnectionState = { status: '', attempt: 0, inRoom: false }

export function useSignalR() {
  const session = useRef<ReturnType<typeof createChatSession> | null>(null)
  const [state, setState] = useState(idle)

  useEffect(warmUpChat, [])
  useEffect(() => () => {
    session.current?.stop()
    session.current = null
  }, [])

  function connect(identity: JoinRequest, handlers: ChatHandlers) {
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

  async function invoke<K extends keyof ChatCommands>(method: K, ...args: ChatCommands[K]) {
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
  return { hub: state.hub, status, attempt, inRoom, connect, disconnect, invoke, retry: () => session.current?.start() }
}
