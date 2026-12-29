import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { emptyTimeline, messagesReducer } from '../model/messages'
import type { ChatMessage, DraftTarget } from '../model/types'
import { upload } from '../services/files'
import { useSignalR } from './useSignalR'

function guestKey() {
  const key = 'ishowchat.guest'
  try {
    const saved = localStorage.getItem(key)
    if (saved) return saved
    const guest = crypto.randomUUID()
    localStorage.setItem(key, guest)
    return guest
  } catch { return crypto.randomUUID() }
}

export function useChat() {
  const { connect, disconnect, invoke, hub, ...status } = useSignalR()
  const [identity, setIdentity] = useState({ user: '', room: '' })
  const [access, setAccess] = useState({ actor: '', ticket: '' })
  const [timeline, dispatch] = useReducer(messagesReducer, emptyTimeline)
  const [usersOnline, setUsersOnline] = useState<string[]>([])
  const [typingUser, setTypingUser] = useState('')
  const [error, setError] = useState('')
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const systemId = useRef(0)

  useEffect(() => () => clearTimeout(typingTimer.current), [])

  function join(user: string, room: string) {
    setIdentity({ user, room })
    connect({ UserName: user, Room: room, GuestKey: guestKey() }, {
      sessionReady(actor, ticket) {
        dispatch({ type: 'clear' })
        setAccess({ actor, ticket })
      },
      receiveHistory: history => dispatch({ type: 'history', history }),
      receiveMessage(name, message, _sentiment, _time, item) {
        if (item) dispatch({ type: 'received', item })
        else if (name === 'System') dispatch({ type: 'received', item: {
          id: --systemId.current, authorId: null, userName: name, message, sentiment: null,
          revision: 0, reactions: [], isRead: false, isPinned: false, edited: false,
        } })
      },
      messageDeleted: id => dispatch({ type: 'deleted', id }),
      messageChanged: item => dispatch({ type: 'changed', item }),
      updateUserList: setUsersOnline,
      userTyping(name) {
        setTypingUser(name)
        clearTimeout(typingTimer.current)
        typingTimer.current = setTimeout(() => setTypingUser(''), 3000)
      },
      joinedRoom: room => console.debug('Joined:', room),
    })
  }

  function leave() {
    disconnect()
    clearTimeout(typingTimer.current)
    setTypingUser('')
    setUsersOnline([])
    setError('')
    dispatch({ type: 'clear' })
    setIdentity({ user: '', room: '' })
    setAccess({ actor: '', ticket: '' })
  }

  const find = useCallback(async (query: string | null, before = 0) => {
    if (!hub) throw new Error('Offline')
    const items = await hub.invoke<ChatMessage[]>('SearchMessages', query, before)
    return items
  }, [hub])

  useEffect(() => {
    if (!hub) return
    let active = true
    async function loadPins() {
      let before = 0
      while (active) {
        const items = await find(null, before)
        if (!active) return
        dispatch({ type: 'cache', items })
        if (items.length < 50) return
        before = items[items.length - 1].id
      }
    }
    loadPins().catch(() => { if (active) setError('Pinned messages unavailable.') })
    return () => { active = false }
  }, [hub, find])

  async function sendMessage(text: string, target: DraftTarget | null, file: File | null) {
    if (target?.kind === 'edit') return invoke('EditMessage', target.item.id, text)
    const reply = target?.item.id ?? null
    if (!file) return invoke('PostMessage', text, reply)
    try { return await upload(access.ticket, file, text, reply) }
    catch { return false }
  }

  async function check(result: Promise<boolean>) {
    if (!await result) setError('Could not update this message. Please try again.')
  }

  const markAsRead = useCallback(async (id: number) => {
    if (!hub) return
    try { await hub.invoke('MessageRead', identity.room, String(id)) }
    catch { /* Visibility is checked again when the hub reconnects. */ }
  }, [hub, identity.room])

  return {
    session: { ...status, join, leave },
    ...identity, ...access, timeline, usersOnline, typingUser, error,
    dismiss: () => setError(''),
    sendMessage, find, markAsRead,
    sendTyping: () => invoke('SendTypingNotification', identity.room, identity.user),
    deleteMessage: (id: number) => check(invoke('DeleteMessage', id)),
    sendReaction: (id: number, type: string) => check(invoke('SendReaction', identity.room, String(id), type)),
    pin: (id: number, pinned: boolean) => check(invoke('PinMessage', id, pinned)),
  }
}

export type Chat = ReturnType<typeof useChat>
