import type { Chat } from '../hooks/useChat'
import { useRef, useState } from 'react'
import { Send, Smile, LoaderCircle } from 'lucide-react'

type Props = Pick<Chat, 'sendMessage' | 'sendTyping'> & { connected: boolean }

export function MessageComposer({ connected, sendMessage, sendTyping }: Props) {
  const [msg, setMsg] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)

  return (
    <footer className="composer">
      {sendError && <p role="alert">Delivery unconfirmed. Check the chat before retrying.</p>}
      <form onSubmit={async e => {
        e.preventDefault()
        if (!connected || sending || !msg.trim()) return
        setSending(true)
        const sent = await sendMessage(msg)
        setSending(false)
        setSendError(!sent)
        if (sent) setMsg(current => current === msg ? '' : current)
      }}>
        <div className="entry">
          <div onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
            onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
            <button type="button" className="icon" aria-label="Emoji" aria-expanded={open} onClick={() => setOpen(!open)}><Smile /></button>
            {open && <div className="emojis">
              {['😀','😂','😍','😎','🥹','🤔','👍','❤️','🔥','👏','🚀','🎉'].map(emoji =>
                <button type="button" key={emoji} onClick={() => {
                  const field = input.current
                  if (!field) return
                  const start = field.selectionStart ?? msg.length
                  const end = field.selectionEnd ?? start
                  setMsg(msg.slice(0, start) + emoji + msg.slice(end))
                  field.focus()
                  requestAnimationFrame(() => field.setSelectionRange(start + emoji.length, start + emoji.length))
                }}>{emoji}</button>)}
            </div>}
          </div>
          <input ref={input} aria-label="Message" placeholder="Message..." value={msg}
            onChange={e => { setMsg(e.target.value); sendTyping() }} />
        </div>
        <button className="send" aria-label="Send" disabled={!connected || sending || !msg.trim()}>
          {sending ? <LoaderCircle className="animate-spin" /> : <Send size={22} />}
        </button>
      </form>
    </footer>
  )
}
