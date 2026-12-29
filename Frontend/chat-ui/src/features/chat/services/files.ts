import { chatUrl } from './chatHub'

export const extensions = '.jpg,.jpeg,.png,.gif,.webp,.pdf,.txt,.csv,.docx,.xlsx,.pptx,.zip,.mp3,.mp4'

export async function upload(ticket: string, file: File, text: string, reply: number | null) {
  const body = new FormData()
  body.set('file', file)
  body.set('text', text)
  if (reply) body.set('replyTo', String(reply))
  const response = await fetch(new URL('/api/messages/files', chatUrl), {
    method: 'POST', body, headers: { 'X-Chat-Session': ticket },
  })
  return response.ok
}

export async function download(ticket: string, id: number, signal?: AbortSignal) {
  const response = await fetch(new URL('/api/messages/' + id + '/file', chatUrl), {
    signal, headers: { 'X-Chat-Session': ticket },
  })
  if (!response.ok) throw new Error('File unavailable')
  return URL.createObjectURL(await response.blob())
}
