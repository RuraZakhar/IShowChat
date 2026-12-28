import type { ReactNode } from 'react'
import { useState } from 'react'

interface LobbyProps {
  joinChat: (user: string, room: string) => void
  notice: ReactNode
  busy: boolean
}

export const Lobby = ({ joinChat, notice, busy }: LobbyProps) => {
  const [user, setUser] = useState('');
  const [room, setRoom] = useState('');

  return (
    <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
      <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Login to IShowChat</h2>
      <input
        className="w-full p-3 mb-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        disabled={busy}
        placeholder="Your name..."
        value={user}
        onChange={e => setUser(e.target.value)}
      />
      <input
        className="w-full p-3 mb-6 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        disabled={busy}
        placeholder="Room name..."
        value={room}
        onChange={e => setRoom(e.target.value)}
      />
      <button
        onClick={() => joinChat(user, room)}
        disabled={busy || !user || !room}
        className="w-full bg-blue-600 text-white p-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition"
      >
        {busy ? 'Join pending' : 'Join'}
      </button>
      {notice}
    </div>
  );
};
