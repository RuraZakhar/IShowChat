import { chatUrl } from './chatHub'

export const extensions = '.jpg,.jpeg,.png,.gif,.webp,.pdf,.txt,.csv,.docx,.xlsx,.pptx,.zip,.mp3,.mp4'

export type FileTicket = { session: string; token: string }

function headers(ticket: FileTicket) {
  return { 'X-Chat-Session': ticket.session, Authorization: 'Bearer ' + ticket.token }
}

export async function upload(ticket: FileTicket, file: File, text: string, reply: number | null) {
  const body = new FormData()
  body.set('file', file)
  body.set('text', text)
  if (reply) body.set('replyTo', String(reply))
  const response = await fetch(new URL('/api/messages/files', chatUrl), {
    method: 'POST', body, headers: headers(ticket),
  })
  return response.ok
}

export async function download(ticket: FileTicket, id: number, signal?: AbortSignal) {
  const response = await fetch(new URL('/api/messages/' + id + '/file', chatUrl), {
    signal, headers: headers(ticket),
  })
  if (!response.ok) throw new Error('File unavailable')
  return URL.createObjectURL(await response.blob())
}
