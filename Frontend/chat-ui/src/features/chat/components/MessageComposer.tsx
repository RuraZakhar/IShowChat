import type { Chat } from '../hooks/useChat'
import type { DraftTarget } from '../model/types'
import { extensions } from '../services/files'
import { useEffect, useRef, useState } from 'react'
import { Send, Smile, LoaderCircle, Paperclip, X, Check } from 'lucide-react'

type Props = Pick<Chat, 'sendMessage' | 'sendTyping'> & { connected: boolean; target: DraftTarget | null; cancel: () => void; finish: () => void }

export function MessageComposer({ connected, sendMessage, sendTyping, target, cancel, finish }: Props) {
  const [draft, setDraft] = useState('')
  const [edit, setEdit] = useState<{ id: number; text: string } | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const editing = target?.kind === 'edit'
  const msg = editing ? (edit?.id === target.item.id ? edit.text : target.item.message) : draft
  function setMsg(text: string) {
    if (editing) setEdit({ id: target.item.id, text })
    else setDraft(text)
  }
  const valid = msg.trim() || (!editing && file)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => { if (target) input.current?.focus() }, [target])

  return (
    <footer className="composer">
      {target && <div className="room-bar">
        <b>{editing ? 'Edit message' : 'Reply to ' + target.item.userName}</b>
        <span>{target.item.message || target.item.fileName}</span>
        <button className="icon" aria-label="Cancel action" onClick={() => { setEdit(null); cancel() }}><X /></button>
      </div>}
      {file && !editing && <div className="room-bar"><Paperclip /><span>{file.name}</span>
        <button className="icon" aria-label="Remove file" onClick={() => setFile(null)}><X /></button></div>}
      {fileError && <p role="alert">{fileError}</p>}
      {sendError && <p role="alert">Delivery unconfirmed. Check the chat before retrying.</p>}
      <form onSubmit={async e => {
        e.preventDefault()
        if (!connected || sending || !valid) return
        setSending(true)
        const sent = await sendMessage(msg, target, editing ? null : file)
        setSending(false)
        setSendError(!sent)
        if (sent) {
          if (!editing) {
            setDraft(current => current === msg ? '' : current)
            setFile(null)
          }
          setEdit(null)
          finish()
        }
      }}>
        <div className="entry">
          {!editing && <>
            <input hidden type="file" ref={picker} accept={extensions} onChange={e => {
              const selected = e.target.files?.[0]
              e.target.value = ''
              if (!selected) return
              const validFile = selected.size > 0 && selected.size <= 5 * 1024 * 1024 &&
                extensions.split(',').some(ext => selected.name.toLowerCase().endsWith(ext))
              setFile(validFile ? selected : null)
              setFileError(validFile ? '' : 'Choose an image, document, ZIP, MP3 or MP4 up to 5 MB.')
            }} />
            <button type="button" className="icon" aria-label="Attach file" disabled={sending}
              onClick={() => picker.current?.click()}><Paperclip /></button>
          </>}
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
          <input maxLength={4000} ref={input} aria-label="Message" placeholder="Message..." value={msg}
            onChange={e => { setMsg(e.target.value); sendTyping() }} />
        </div>
        <button className="send" aria-label="Send" disabled={!connected || sending || !valid}>
          {sending ? <LoaderCircle className="animate-spin" /> : editing ? <Check /> : <Send size={22} />}
        </button>
      </form>
    </footer>
  )
}
