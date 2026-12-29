import { useEffect, useRef, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { download, type FileTicket } from '../services/files'
import type { ChatMessage } from '../model/types'

export function Attachment({ item, ticket }: { item: ChatMessage; ticket: FileTicket }) {
  const [preview, setPreview] = useState('')
  const [failed, setFailed] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const [nearby, setNearby] = useState(false)
  useEffect(() => {
    if (!item.imageType || !button.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true)
        observer.disconnect()
      }
    }, { rootMargin: '240px' })
    observer.observe(button.current)
    return () => observer.disconnect()
  }, [item.imageType])

  useEffect(() => {
    if (!item.imageType || !nearby) return
    const controller = new AbortController()
    let url = ''
    download(ticket, item.id, controller.signal).then(source => {
      url = source
      if (controller.signal.aborted) URL.revokeObjectURL(source)
      else setPreview(source)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url) }
  }, [ticket, item.id, item.imageType, nearby])

  async function save() {
    try {
      const url = preview || await download(ticket, item.id)
      const link = document.createElement('a')
      link.href = url
      link.download = item.fileName || 'attachment'
      link.click()
      if (!preview) setTimeout(() => URL.revokeObjectURL(url), 30000)
      setFailed(false)
    } catch { setFailed(true) }
  }

  return <button ref={button} className="attachment" onClick={save} title="Download file">
    {item.imageType && !preview && !failed && <div className="photo-placeholder" />}
    {preview && <img src={preview} alt={item.fileName} onError={() => setFailed(true)} />}
    <span><FileText size={17} /><span>{item.fileName} · {Math.ceil((item.fileSize ?? 0)/1024)} KB</span><Download size={16} /></span>
    {failed && <small>File unavailable. Tap to retry.</small>}
  </button>
}
