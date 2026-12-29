import { useState, type ReactNode } from 'react'
import { ArrowRight, Hash, LoaderCircle, UserRound } from 'lucide-react'

interface LobbyProps {
  joinChat: (user: string, room: string) => void
  themeToggle: ReactNode
  notice: ReactNode
  busy: boolean
}

export function Lobby({ joinChat, notice, busy, themeToggle }: LobbyProps) {
  const [user, setUser] = useState('')
  const [room, setRoom] = useState('')
  const valid = user.trim() && room.trim()

  return (
    <main className="lobby">
      <form className="login" onSubmit={event => {
        event.preventDefault()
        if (!busy && valid) joinChat(user.trim(), room.trim())
      }}>
        {themeToggle}
        <img src="/favicon.svg" alt="" width="86" height="86" />
        <h1>IShowChat</h1>
        <p>Enter your name and a room to start chatting.</p>
        <label>Your name
          <span className="field"><UserRound />
            <input disabled={busy} maxLength={80} placeholder="Display name" autoComplete="nickname"
              value={user} onChange={e => setUser(e.target.value)} required />
          </span>
        </label>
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
      </form>
    </main>
  )
}
