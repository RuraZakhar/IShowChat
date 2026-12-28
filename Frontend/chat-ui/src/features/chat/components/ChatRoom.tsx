import type { ReactNode } from 'react'
import type { Chat } from '../hooks/useChat'
import { OnlineUsers } from './OnlineUsers'
import { MessageList } from './MessageList'
import { MessageComposer } from './MessageComposer'


type Props = Omit<Chat, 'session'> & { notice: ReactNode; connected: boolean; onLeave: () => void }

export function ChatRoom({
  room, user: currentUser, usersOnline, messages, typingUser,
  notice, connected, onLeave, sendMessage, sendTyping, sendReaction, markAsRead,
}: Props) {
  return (
    <div className="bg-white w-full max-w-4xl h-[700px] rounded-2xl shadow-2xl flex overflow-hidden">
      <OnlineUsers usersOnline={usersOnline} />
      <div className="flex-1 flex flex-col">
        <div className="bg-blue-600 p-4 text-white flex justify-between items-center">
          <div>
            <h2 className="font-bold">Room: {room}</h2>
            <p className="text-xs opacity-80">Logged in as: {currentUser}</p>
          </div>
          <button onClick={onLeave} className="bg-red-500 hover:bg-red-600 px-4 py-1 rounded-lg text-sm transition">Logout</button>
        </div>

        {notice}
        <MessageList
          messages={messages}
          typingUser={typingUser}
          currentUser={currentUser}
          connected={connected}
          markAsRead={markAsRead}
          sendReaction={sendReaction}
        />
        <MessageComposer connected={connected} sendMessage={sendMessage} sendTyping={sendTyping} />
      </div>
    </div>
  )
}
