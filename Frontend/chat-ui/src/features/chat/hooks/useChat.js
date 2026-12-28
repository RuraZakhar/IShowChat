import { useEffect, useReducer, useRef, useState } from 'react'
import { messagesReducer } from '../model/messages'
import { useSignalR } from './useSignalR'

export function useChat() {
  const { connect, disconnect, invoke, ...status } = useSignalR()
  const [identity, setIdentity] = useState(null)
  const [messages, dispatch] = useReducer(messagesReducer, [])
  const [usersOnline, setUsersOnline] = useState([])
  const [typingUser, setTypingUser] = useState('')
  const typingTimer = useRef(null)

  useEffect(() => () => clearTimeout(typingTimer.current), [])

  function join(user, room) {
    setIdentity({ user, room })
    connect({ UserName: user, Room: room }, {
      receiveHistory: history => dispatch({ type: 'history', history }),
      receiveMessage(user, message, sentiment) {
        // The current SignalR event does not include a database ID.
        dispatch({ type: 'received', message: { id: crypto.randomUUID(), user, message, sentiment } })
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
    setIdentity(null)
  }

  return {
    session: { ...status, join, leave },
    ...identity,
    messages, usersOnline, typingUser,
    sendMessage: text => invoke('SendMessage', text),
    sendTyping: () => invoke('SendTypingNotification', identity.room, identity.user),
    sendReaction: (id, type) => invoke('SendReaction', identity.room, id, type),
    markAsRead: id => invoke('MessageRead', identity.room, id),
  }
}
