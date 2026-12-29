import type { Chat } from '../hooks/useChat'
import { useEffect, useRef } from 'react'
import { MessageBubble, type Actions } from './MessageBubble'
import type { ChatMessage } from '../model/types'

type Props = Pick<Chat, 'typingUser'> & {
  messages: ChatMessage[]
  actions: Actions
  filtered: boolean
  more: boolean
  loadMore: () => void
}

export function MessageList({ messages, typingUser, actions, filtered, more, loadMore }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const last = messages.at(-1)
  useEffect(() => {
    const box = container.current
    if (!box || filtered) return
    if (follow.current || last?.authorId === actions.actor) box.scrollTop = box.scrollHeight
  }, [last?.id, last?.authorId, actions.actor, typingUser, filtered])

  return (
    <div className="messages" ref={container} onScroll={e => {
      const box = e.currentTarget
      follow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 90
    }} onLoadCapture={() => {
      const box = container.current
      if (box && !filtered && follow.current) box.scrollTop = box.scrollHeight
    }}>
      {messages.map(message => <MessageBubble key={message.id} message={message} actions={actions} />)}
      {filtered && !messages.length && <div className="system">No messages found</div>}
      {more && <button className="system block" onClick={loadMore}>Older results</button>}
      {!filtered && typingUser && <div className="system animate-pulse">{typingUser} is typing...</div>}
    </div>
  )
}
