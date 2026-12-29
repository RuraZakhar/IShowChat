import { useEffect, useState, type ReactNode } from 'react'
import { Hash, LogOut, UsersRound, Search, X, Pin } from 'lucide-react'
import type { Chat } from '../hooks/useChat'
import type { ChatMessage, DraftTarget } from '../model/types'
import { OnlineUsers } from './OnlineUsers'
import { MessageList } from './MessageList'
import { MessageComposer } from './MessageComposer'

type Props = Omit<Chat, 'session'> & { themeToggle: ReactNode; notice: ReactNode; connected: boolean; onLeave: () => void }

export function ChatRoom({
  room, user, usersOnline, timeline, typingUser, themeToggle, notice, connected, onLeave,
  sendMessage, sendTyping, sendReaction, deleteMessage, markAsRead, pin, actor, ticket, find, error, dismiss,
}: Props) {
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState<DraftTarget | null>(null)
  const [mode, setMode] = useState<'chat' | 'search' | 'pins'>('chat')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ChatMessage[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [before, setBefore] = useState(0)
  const pinned = Object.values(timeline.items).filter(m => m.isPinned).reverse()
  const term = query.trim()
  const searching = mode === 'search' && !!term
  const filtered = searching || mode === 'pins'
  const messages = searching ? results.filter(m => !timeline.deleted.has(m.id)).map(m => {
    const current = timeline.items[m.id]
    const result = current?.revision >= m.revision ? current : m
    return result.replyToId && timeline.deleted.has(result.replyToId)
      ? { ...result, quote: null, quoteUser: null } : result
  }) : mode === 'pins' ? pinned : timeline.order.map(id => timeline.items[id])

  useEffect(() => {
    if (!searching || !connected) return
    let active = true
    const timer = setTimeout(async () => {
      setBusy(true)
      setFailed(false)
      try {
        const rows = await find(term, before)
        if (active) {
          setResults(previous => before ? [...previous.filter(item => item.id >= before), ...rows] : rows)
          setMore(rows.length === 50)
        }
      } catch { if (active) setFailed(true) }
      finally { if (active) setBusy(false) }
    }, 250)
    return () => { active = false; clearTimeout(timer) }
  }, [searching, term, query, before, connected, find])

  function reset() {
    setMode('chat')
    setQuery('')
    setBefore(0)
    setResults([])
    setMore(false)
    setFailed(false)
    setBusy(false)
  }

  return (
    <main className="chat" onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      <div className={open ? 'sidebar expanded' : 'sidebar'}>
        <button className="shade mobile" aria-label="Back to chat" onClick={() => setOpen(false)} />
        <OnlineUsers usersOnline={usersOnline} currentUser={user} connected={connected} onClose={() => setOpen(false)} />
      </div>
      <section className="conversation">
        <header className="room">
          <span className="room-icon"><Hash /></span>
          <div><h1>{room}</h1><p>{connected ? usersOnline.length + ' online' : 'Disconnected'}</p></div>
          <button className="icon" aria-label="Search messages" onClick={() => { reset(); if (mode !== 'search') setMode('search') }}><Search /></button>
          {themeToggle}
          <button className="icon mobile" aria-label="Show members" aria-expanded={open} onClick={() => setOpen(true)}><UsersRound /></button>
          <button className="icon leave" aria-label="Leave room" title="Leave room" onClick={onLeave}><LogOut /></button>
        </header>
        {notice}
        {mode === 'search' && <div className="room-bar">
          <Search />
          <input autoFocus type="search" maxLength={120} placeholder="Search messages, people or files" value={query}
            onKeyDown={e => { if (e.key === 'Escape') reset() }}
            onChange={e => {
              setBefore(0); setResults([]); setMore(false); setFailed(false); setBusy(false)
              setQuery(e.target.value)
            }} />
          {busy && '…'}
          <button className="icon" aria-label="Close search" onClick={reset}><X /></button>
        </div>}
        {mode === 'pins' && <div className="room-bar"><Pin />Pinned messages
          <button className="icon ml-auto" aria-label="Close pinned" onClick={reset}><X /></button></div>}
        {mode === 'chat' && pinned.length > 0 && <button className="room-bar" onClick={() => setMode('pins')}>
          <Pin /><b>Pinned ({pinned.length})</b><span>{pinned[0].message || pinned[0].fileName}</span>
        </button>}
        {(error || failed) && <div className="room-bar" role="alert">{error || 'Search unavailable.'}
          <button className="icon ml-auto" onClick={() => { dismiss(); setFailed(false) }}><X /></button></div>}
        <MessageList key={mode} messages={messages} typingUser={typingUser} filtered={filtered}
          more={searching && more && !busy} loadMore={() => setBefore(results.at(-1)?.id ?? 0)}
          actions={{ actor, ticket, connected, markAsRead, sendReaction, deleteMessage, pin, select: item => { reset(); setTarget(item) } }} />
        <MessageComposer connected={connected} sendMessage={sendMessage} sendTyping={sendTyping}
          target={target && !timeline.deleted.has(target.item.id) ? target : null} cancel={() => setTarget(null)} finish={() => { reset(); setTarget(null) }} />
      </section>
    </main>
  )
}
