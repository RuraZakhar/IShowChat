import type { Chat } from '../hooks/useChat'
import { useState } from 'react'


type Props = Pick<Chat, 'sendMessage' | 'sendTyping'> & { connected: boolean }

export function MessageComposer({ connected, sendMessage, sendTyping }: Props) {
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);

  return (
    <>
      {sendError && <p role="alert" className="text-red-700 px-4">Delivery unconfirmed. Check the chat before retrying.</p>}
      <form
        onSubmit={async e => {
          e.preventDefault();
          if (!connected || sending || !msg) return;
          setSending(true);
          const sent = await sendMessage(msg);
          setSending(false);
          setSendError(!sent);
          if (sent) setMsg(current => current === msg ? '' : current);
        }}
        className="p-4 bg-white border-t flex gap-2"
      >
        <input
          className="flex-1 p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Message..."
          value={msg}
          onKeyDown={() => sendTyping()}
          onChange={e => setMsg(e.target.value)}
        />
        <button type="submit" disabled={!connected || sending} className="disabled:opacity-50 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition font-medium">Send</button>
      </form>
    </>
  )
}
