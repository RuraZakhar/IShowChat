import { messageTime } from '../model/time'
import { Check, CheckCheck, SmilePlus } from 'lucide-react'
import { useState } from 'react'
import type { ChatMessage } from '../model/types'
import type { Chat } from '../hooks/useChat'
import { Avatar } from './Avatar'

type Props = Pick<Chat, 'markAsRead' | 'sendReaction'> & { message: ChatMessage; currentUser: string; connected: boolean }

export function MessageBubble({ message: m, currentUser, connected, markAsRead, sendReaction }: Props) {
  const [open, setOpen] = useState(false)
  const time = messageTime(m.timestamp)
  const mine = m.user === currentUser
  if (m.user === 'System' && !m.timestamp && !mine) return <div className="system">{m.message}</div>
  return (
    <article className={mine ? 'line mine' : 'line'}
      onMouseEnter={() => connected && !mine && !m.isRead && markAsRead(m.id)}>
      {!mine && <Avatar name={m.user} />}
      <div className="bubble" data-tone={m.sentiment?.toLowerCase()}>
        {!mine && <strong>{m.user}</strong>}
        {m.message}
        <span className="message-meta">
          {time && <time dateTime={time.iso} title={time.full}>{time.label}</time>}
          {mine && (m.isRead ? <CheckCheck aria-label="Read" /> : <Check aria-label="Sent" />)}
        </span>
        {m.reactions.length > 0 && <div className="reactions">
          {m.reactions.map((r, i) => <span key={i} title={r.user}>{r.type}</span>)}
        </div>}
      </div>
      <div className="react-menu" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
        onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
        <button className="react-trigger" aria-label="React" disabled={!connected} aria-expanded={open}
          onClick={() => setOpen(!open)}><SmilePlus size={17} /></button>
        {open && <div className="choices">
          {['👍','❤️'].map(type => <button key={type} disabled={!connected} onClick={() => {
            sendReaction(m.id, type)
            setOpen(false)
          }}>{type}</button>)}
        </div>}
      </div>
    </article>
  )
}
