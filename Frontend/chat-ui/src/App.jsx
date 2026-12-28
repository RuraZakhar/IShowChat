import { Lobby } from './features/lobby/Lobby'
import { ChatRoom } from './features/chat/components/ChatRoom'
import { ConnectionNotice } from './features/chat/components/ConnectionNotice'
import { useChat } from './features/chat/hooks/useChat'

export default function App() {
  const { session, ...chat } = useChat()
  const notice = <ConnectionNotice session={session} />

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      {session.inRoom ? (
        <ChatRoom {...chat} notice={notice} connected={session.status === 'ready'} onLeave={session.leave} />
      ) : (
        <Lobby joinChat={session.join} notice={notice} busy={!!session.status} />
      )}
    </div>
  )
}
