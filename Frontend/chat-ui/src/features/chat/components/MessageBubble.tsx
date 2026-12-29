import { messageTime } from '../model/time'
import { Check, CheckCheck, Ellipsis, Pencil, Pin, Reply, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ChatMessage, DraftTarget } from '../model/types'
import type { Chat } from '../hooks/useChat'
import { Avatar } from './Avatar'
import { Attachment } from './Attachment'

export type Actions = Pick<Chat, 'actor' | 'ticket' | 'markAsRead' | 'sendReaction' | 'pin' | 'deleteMessage'> & {
  connected: boolean
  select: (target: DraftTarget) => void
}

export function MessageBubble({ message: m, actions }: { message: ChatMessage; actions: Actions }) {
  const { actor, ticket, connected, markAsRead, sendReaction, pin, select } = actions
  const [open, setOpen] = useState<{ top: number; left: number } | null>(null)
  const confirmation = useRef<HTMLDialogElement>(null)
  const line = useRef<HTMLElement>(null)
  const time = messageTime(m.timestamp)
  const mine = !!actor && m.authorId === actor

  useEffect(() => {
    if (mine || !connected || !m.authorId || m.isRead || !line.current) return
    let visible = false
    let timer: ReturnType<typeof setTimeout>
    function check() {
      clearTimeout(timer)
      if (visible && document.visibilityState === 'visible' && document.hasFocus())
        timer = setTimeout(() => markAsRead(m.id), 400)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRect.height >= Math.min(20, entry.boundingClientRect.height)
      check()
    }, { threshold: [0, 0.1, 0.5, 1] })
    observer.observe(line.current)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    window.addEventListener('blur', check)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.removeEventListener('blur', check)
    }
  }, [mine, connected, m.authorId, m.isRead, m.id, markAsRead])

  if (m.id < 0) return <div className="system">{m.message}</div>
  const emojis = [...new Set(m.reactions.map(r => r.type))]
  return (
    <article ref={line} className={mine ? 'line mine' : 'line'}>
      {!mine && <Avatar name={m.userName} />}
      <div className="bubble" data-tone={m.sentiment?.toLowerCase()}>
        {!mine && <strong>{m.userName}</strong>}
        {m.replyToId && <blockquote>{m.quote == null ? <i>Message deleted</i> : <><b>{m.quoteUser}</b>{m.quote}</>}</blockquote>}
        {m.fileName && <Attachment item={m} ticket={ticket} />}
        {m.message}
        <span className="message-meta">
          {m.isPinned && <Pin aria-label="Pinned" />}
          {m.edited && 'edited'}
          {time && <time dateTime={time.iso} title={time.full}>{time.label}</time>}
          {mine && (m.isRead ? <CheckCheck aria-label="Read" /> : <Check aria-label="Sent" />)}
        </span>
        {emojis.length > 0 && <div className="reactions">
          {emojis.map(type => {
            const group = m.reactions.filter(r => r.type === type)
            return <button key={type} disabled={!connected} aria-pressed={group.some(r => r.actor === actor)}
              title={group.map(r => r.user).join(', ')} onClick={() => sendReaction(m.id, type)}>{type} {group.length}</button>
          })}
        </div>}
      </div>
      <div className="react-menu" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null) }}
        onKeyDown={e => { if (e.key === 'Escape') setOpen(null) }}>
        <button className="react-trigger" aria-label="Message actions" disabled={!connected} aria-expanded={!!open}
          onClick={e => {
            const { left, top } = e.currentTarget.getBoundingClientRect()
            setOpen(open ? null : { left: Math.max(8, Math.min(left - 92, window.innerWidth - 240)),
              top: top + 270 < window.innerHeight ? top + 30 : Math.max(8, top - 245) })
          }}><Ellipsis size={18} /></button>
        {open && <div className="actions" style={open} onMouseDown={e => e.preventDefault()} onClick={() => setOpen(null)}>
          <div>{['👍','❤️','😂','🔥','😮','😢'].map(type => <button key={type}
            onClick={() => sendReaction(m.id, type)}>{type}</button>)}</div>
          <button onClick={() => select({ kind: 'reply', item: m })}><Reply />Reply</button>
          {mine && <button onClick={() => select({ kind: 'edit', item: m })}><Pencil />Edit</button>}
          <button onClick={() => pin(m.id, !m.isPinned)}><Pin />{m.isPinned ? 'Unpin' : 'Pin'}</button>
          {mine && <button className="danger" onClick={() => confirmation.current?.showModal()}><Trash2 />Delete</button>}
        </div>}
      </div>
      {mine && <dialog ref={confirmation} className="delete-confirm" aria-label="Delete message">
        <h2>Delete this message?</h2>
        <p>This will remove the message{m.fileName ? ' and its attachment' : ''} for everyone in this room. This cannot be undone.</p>
        <form method="dialog">
          <button>Cancel</button>
          <button disabled={!connected} onClick={() => actions.deleteMessage(m.id)}>Delete for everyone</button>
        </form>
      </dialog>}
    </article>
  )
}
