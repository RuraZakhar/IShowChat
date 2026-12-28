import type { Chat } from '../hooks/useChat'
import { useEffect, useRef } from 'react'
import { MessageBubble } from './MessageBubble'


type Props = Pick<Chat, 'messages' | 'typingUser' | 'markAsRead' | 'sendReaction'> & { currentUser: string; connected: boolean }

export function MessageList({ messages, typingUser, currentUser, connected, markAsRead, sendReaction }: Props) {
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50">
      {messages.map(message => (
        <MessageBubble
          key={message.id}
          message={message}
          currentUser={currentUser}
          connected={connected}
          markAsRead={markAsRead}
          sendReaction={sendReaction}
        />
      ))}
      {typingUser && (
        <div className="text-xs text-gray-400 italic animate-pulse">
          {typingUser} is typing...
        </div>
      )}
      <div ref={chatEndRef} />
    </div>
  )
}
