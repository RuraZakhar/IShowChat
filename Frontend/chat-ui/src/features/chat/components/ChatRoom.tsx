import { useState, type ReactNode } from 'react'
import { Hash, LogOut, UsersRound } from 'lucide-react'
import type { Chat } from '../hooks/useChat'
import { OnlineUsers } from './OnlineUsers'
import { MessageList } from './MessageList'
import { MessageComposer } from './MessageComposer'

type Props = Omit<Chat, 'session'> & { themeToggle: ReactNode; notice: ReactNode; connected: boolean; onLeave: () => void }

export function ChatRoom({
  room, user: currentUser, usersOnline, messages, typingUser,
  themeToggle, notice, connected, onLeave, sendMessage, sendTyping, sendReaction, markAsRead,
}: Props) {
  const [open, setOpen] = useState(false)
  return (
    <main className="chat" onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      <div className={open ? 'sidebar expanded' : 'sidebar'}>
        <button className="shade mobile" aria-label="Back to chat" onClick={() => setOpen(false)} />
        <OnlineUsers usersOnline={usersOnline} currentUser={currentUser} connected={connected} onClose={() => setOpen(false)} />
      </div>
      <section className="conversation">
        <header className="room">
          <span className="room-icon"><Hash /></span>
          <div><h1>{room}</h1>
            <p>{connected ? usersOnline.length + ' online' : 'Disconnected'}</p>
          </div>
          {themeToggle}
          <button className="icon mobile" aria-label="Show members" aria-expanded={open} onClick={() => setOpen(true)}><UsersRound /></button>
          <button className="icon leave" aria-label="Leave room" title="Leave room" onClick={onLeave}><LogOut /></button>
        </header>
        {notice}
        <MessageList messages={messages} typingUser={typingUser} currentUser={currentUser}
          connected={connected} markAsRead={markAsRead} sendReaction={sendReaction} />
        <MessageComposer connected={connected} sendMessage={sendMessage} sendTyping={sendTyping} />
      </section>
    </main>
  )
}
