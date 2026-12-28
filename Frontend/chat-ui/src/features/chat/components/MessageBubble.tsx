import type { ChatMessage } from '../model/types'
import type { Chat } from '../hooks/useChat'

type Props = Pick<Chat, 'markAsRead' | 'sendReaction'> & { message: ChatMessage; currentUser: string; connected: boolean }

export function MessageBubble({ message: m, currentUser, connected, markAsRead, sendReaction }: Props) {
  const getSentimentStyles = (m: ChatMessage) => {
    if (m.user === currentUser) return 'bg-blue-600 text-white rounded-tr-none';

    switch (m.sentiment) {
      case 'positive':
        return 'bg-green-100 text-green-900 border-green-200 rounded-tl-none border';
      case 'negative':
        return 'bg-red-100 text-red-900 border-red-200 rounded-tl-none border';
      default:
        return 'bg-white text-gray-800 border rounded-tl-none';
    }
  };

  return (
    <div
      className={`flex flex-col ${m.user === currentUser ? 'items-end' : 'items-start'}`}
      onMouseEnter={() => connected && m.user !== currentUser && !m.isRead && markAsRead(m.id)}
    >
      <span className="text-xs text-gray-500 mb-1 px-1">{m.user}</span>
      <div className="group relative">
        <div className={`p-3 rounded-2xl shadow-sm transition-colors duration-300 ${getSentimentStyles(m)}`}>
          {m.message}
          {m.user === currentUser && (
            <span className="ml-2 text-[10px] opacity-70">{m.isRead ? '✓✓' : '✓'}</span>
          )}
        </div>

        <div className={`absolute top-0 ${m.user === currentUser ? '-left-12' : '-right-12'} hidden group-hover:flex gap-1 bg-white border rounded-full p-1 shadow-md`}>
          <button disabled={!connected} onClick={() => sendReaction(m.id, '👍')} className="hover:scale-125 transition text-sm">👍</button>
          <button disabled={!connected} onClick={() => sendReaction(m.id, '❤️')} className="hover:scale-125 transition text-sm">❤️</button>
        </div>

        {m.reactions.length > 0 && (
          <div className={`flex gap-1 mt-1 ${m.user === currentUser ? 'justify-end' : 'justify-start'}`}>
            {m.reactions.map((r, i) => (
              <span key={i} title={r.user} className="text-xs bg-gray-200 px-1.5 rounded-full">{r.type}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
