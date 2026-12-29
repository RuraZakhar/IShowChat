import { useEffect, useState } from 'react'
import { AccountForm, type Account } from './features/lobby/AccountForm'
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
  const [account, setAccount] = useState<Account | null>(null)
  useEffect(() => {
    if (!account) return
    const timer = setTimeout(() => setAccount(null), account.expiresIn * 1000)
    return () => clearTimeout(timer)
  }, [account])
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
  return (
    <div className="app" data-theme={theme}>
      <Wallpaper />
      {account
        ? <SignedIn account={account} toggle={toggle} logout={() => setAccount(null)} />
        : <AccountForm themeToggle={toggle} onLogin={setAccount} />}
    </div>
  )
}

function SignedIn({ account, toggle, logout }: { account: Account; toggle: React.ReactNode; logout: () => void }) {
  const { session, ...chat } = useChat()
  const notice = <ConnectionNotice session={session} />
  return session.inRoom
    ? <ChatRoom {...chat} themeToggle={toggle} notice={notice} connected={session.status === 'ready'} onLeave={session.leave} />
    : <Lobby themeToggle={toggle} user={account.user} logout={logout} notice={notice} busy={!!session.status}
        joinChat={room => session.join(account.user, room, account.accessToken)} />
}
