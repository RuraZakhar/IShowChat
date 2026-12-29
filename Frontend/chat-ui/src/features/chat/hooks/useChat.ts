import { useEffect, useReducer, useRef, useState } from 'react'
import { messagesReducer } from '../model/messages'
import { useSignalR } from './useSignalR'

export function useChat() {
  const { connect, disconnect, invoke, ...status } = useSignalR()
  const [identity, setIdentity] = useState({ user: '', room: '' })
  const [messages, dispatch] = useReducer(messagesReducer, [])
  const [usersOnline, setUsersOnline] = useState<string[]>([])
  const [typingUser, setTypingUser] = useState('')
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(typingTimer.current), [])

  function join(user: string, room: string) {
    setIdentity({ user, room })
    connect({ UserName: user, Room: room }, {
      receiveHistory: history => dispatch({ type: 'history', history }),
      receiveMessage(user, message, sentiment, timestamp) {
        // The current SignalR event does not include a database ID.
        const sentAt = timestamp ?? (user === 'System' ? undefined : new Date().toISOString())
        dispatch({ type: 'received', message: { id: crypto.randomUUID(), user, message, sentiment, timestamp: sentAt } })
      },
      receiveReaction(id, type, user) {
        dispatch({ type: 'reaction', id, reaction: { type, user } })
      },
      notifyMessageRead: id => dispatch({ type: 'read', id }),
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
    dispatch({ type: 'clear' })
    setIdentity({ user: '', room: '' })
  }

  return {
    session: { ...status, join, leave },
    ...identity,
    messages, usersOnline, typingUser,
    sendMessage: (text: string) => invoke('SendMessage', text),
    sendTyping: () => invoke('SendTypingNotification', identity.room, identity.user),
    sendReaction: (id: string, type: string) => invoke('SendReaction', identity.room, id, type),
    markAsRead: (id: string) => invoke('MessageRead', identity.room, id),
  }
}

export type Chat = ReturnType<typeof useChat>
