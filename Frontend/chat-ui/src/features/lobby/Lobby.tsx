import { useState, type ReactNode } from 'react'
import { ArrowRight, Hash, LoaderCircle } from 'lucide-react'

interface LobbyProps {
  joinChat: (room: string) => void
  user: string
  logout: () => void
  themeToggle: ReactNode
  notice: ReactNode
  busy: boolean
}

export function Lobby({ user, logout, joinChat, notice, busy, themeToggle }: LobbyProps) {
  const [room, setRoom] = useState('')
  const valid = room.trim()

  return (
    <main className="lobby">
      <form className="login" onSubmit={event => {
        event.preventDefault()
        if (!busy && valid) joinChat(room.trim())
      }}>
        {themeToggle}
        <img src="/favicon.svg" alt="" width="86" height="86" />
        <h1>IShowChat</h1>
        <p>Signed in as <strong>{user}</strong></p>
        <label>Room
          <span className="field"><Hash />
            <input disabled={busy} maxLength={120} placeholder="Room name"
              value={room} onChange={e => setRoom(e.target.value)} required />
          </span>
        </label>
        <button className="join" disabled={busy || !valid}>
          {busy ? <>Connecting <LoaderCircle className="animate-spin" /></> : <>Join room <ArrowRight /></>}
        </button>
        {notice}
        <button type="button" className="account-link" onClick={logout}>Sign out</button>
      </form>
    </main>
  )
}
