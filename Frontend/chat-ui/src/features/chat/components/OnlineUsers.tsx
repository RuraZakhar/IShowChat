import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { Avatar } from './Avatar'

type Props = { usersOnline: string[]; currentUser: string; onClose: () => void; connected: boolean }

export function OnlineUsers({ usersOnline, currentUser, onClose, connected }: Props) {
  const [query, setQuery] = useState('')
  const members = usersOnline.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <aside className="people">
      <header><img src="/favicon.svg" width="36" alt="" />IShowChat
        <button className="icon mobile" aria-label="Close members" onClick={onClose}><X /></button>
      </header>
      <label className="filter"><Search /><input type="search" aria-label="Search members" placeholder="Search members"
        value={query} onChange={e => setQuery(e.target.value)} /></label>
      <h2>Members <span>{usersOnline.length}</span></h2>
      <ul>
        {members.map((name, i) => (
          <li key={i}>
            <Avatar name={name} />
            <div><strong>{name}{name === currentUser && usersOnline.indexOf(name) === usersOnline.lastIndexOf(name) && <small> (you)</small>}</strong>
              <span>{connected ? 'online' : 'last seen in room'}</span>
            </div>
          </li>
        ))}
        {!members.length && query && <li>No members found</li>}
      </ul>
      <footer><Avatar name={currentUser} /><div><strong>{currentUser}</strong><span>{connected ? 'Connected' : 'Disconnected'}</span></div></footer>
    </aside>
  )
}
