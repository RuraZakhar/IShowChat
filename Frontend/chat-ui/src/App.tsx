import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Wallpaper } from './Wallpaper'
import { Lobby } from './features/lobby/Lobby'
import { ChatRoom } from './features/chat/components/ChatRoom'
import { ConnectionNotice } from './features/chat/components/ConnectionNotice'
import { useChat } from './features/chat/hooks/useChat'

function initialTheme() {
  try {
    const saved = localStorage.getItem('ishowchat.theme')
    if (saved === 'dark' || saved === 'light') return saved
  } catch { /* Storage may be disabled. */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const { session, ...chat } = useChat()
  const [theme, setTheme] = useState(initialTheme)
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`
  const toggle = (
    <button type="button" className="icon theme" title={label} aria-label={label} onClick={() => {
      setTheme(next)
      try { localStorage.setItem('ishowchat.theme', next) } catch { /* Keep the session preference. */ }
    }}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </button>
  )
  const notice = <ConnectionNotice session={session} />

  return (
    <div className="app" data-theme={theme}>
      <Wallpaper />
      {session.inRoom ? (
        <ChatRoom {...chat} themeToggle={toggle} notice={notice} connected={session.status === 'ready'} onLeave={session.leave} />
      ) : (
        <Lobby themeToggle={toggle} joinChat={session.join} notice={notice} busy={!!session.status} />
      )}
    </div>
  )
}
