import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react'
import { chatUrl, warmUpChat } from '../chat/services/chatHub'

export type Account = { user: string; accessToken: string; expiresIn: number }

export function AccountForm({ themeToggle, onLogin }: {
  themeToggle: ReactNode
  onLogin: (account: Account) => void
}) {
  const [register, setRegister] = useState(false)
  const [user, setUser] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(false)
  useEffect(warmUpChat, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const password = new FormData(event.currentTarget).get('password')
    const username = user.trim()
    setBusy(true)
    setError('')
    setCreated(false)
    try {
      const path = register ? '/api/account/register' : '/api/account/login'
      const response = await fetch(new URL(path, chatUrl), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }), signal: AbortSignal.timeout(90000),
      })
      if (response.status === 409) return setError('That username is taken. Choose another.')
      if (response.status === 429) return setError('Too many attempts. Try again in a minute.')
      if (response.status === 401) return setError('Incorrect username or password, or account temporarily locked.')
      if (response.status === 400) return setError('Use 3–32 letters, digits, dots, underscores or hyphens and a password of 12–128 characters.')
      if (!response.ok) throw new Error()
      if (register) {
        setRegister(false)
        setCreated(true)
        setUser(username)
      } else {
        const { accessToken, expiresIn } = await response.json()
        onLogin({ user: username, accessToken, expiresIn })
      }
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="lobby">
      <form className="login" onSubmit={submit}>
        {themeToggle}
        <img src="/favicon.svg" alt="" width="72" height="72" />
        <h1>IShowChat</h1>
        <p>{created ? 'Account created. Sign in to continue.' : register ? 'Create your account' : 'Sign in to your account'}</p>
        <label>Username
          <span className="field"><UserRound />
            <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
              disabled={busy} required minLength={3} maxLength={32} placeholder="Username"
              value={user} onChange={e => setUser(e.target.value)} />
          </span>
        </label>
        {register && <small>3–32 letters, digits, dots, underscores or hyphens.</small>}
        <label>Password
          <span className="field"><LockKeyhole />
            <input key={String(register)} name="password" type="password" disabled={busy} required
              minLength={12} maxLength={128} placeholder={register ? 'At least 12 characters' : 'Password'}
              autoComplete={register ? 'new-password' : 'current-password'} />
          </span>
        </label>
        {error && <div role="alert">{error}</div>}
        <button className="join" disabled={busy}>
          {busy ? <>Please wait <LoaderCircle className="animate-spin" /></> :
            <>{register ? 'Create account' : 'Sign in'} <ArrowRight /></>}
        </button>
        <button className="account-link" type="button" disabled={busy} onClick={() => {
          setRegister(!register)
          setError('')
          setCreated(false)
        }}>{register ? 'Already have an account? Sign in' : 'Create account'}</button>
      </form>
    </main>
  )
}
