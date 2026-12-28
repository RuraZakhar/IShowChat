import { createChatSession } from './chatSession.js'
import { useState, useEffect, useRef } from 'react';
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';

const chatUrl = "https://ishowchat-api-zakhar-d0bjfwahcfc6adfs.polandcentral-01.azurewebsites.net/chat";

const App = () => {
  const [connection, setConnection] = useState(null);
  const [messages, setMessages] = useState([]);
  const [usersOnline, setUsersOnline] = useState([]);
  const [typingUser, setTypingUser] = useState('');
  const [user, setUser] = useState('');
  const [room, setRoom] = useState('');

  const typingTimeoutRef = useRef(null);

  const session = useRef(null);
  const [status, setStatus] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [inRoom, setInRoom] = useState(false);

  useEffect(() => {
    // Start the API and SQL connection while the visitor fills in the form.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    fetch(new URL("/health/ready", chatUrl), {
      signal: controller.signal,
      cache: "no-store",
    }).catch(() => {
      // Joining has its own retries even if the warm-up request fails.
    }).finally(() => clearTimeout(timer));
    return () => controller.abort();
  }, []);

  useEffect(() => () => {
    session.current?.stop();
    clearTimeout(typingTimeoutRef.current);
  }, []);

  const joinChat = (user, room) => {
    if (session.current) return;
    const build = isActive => {
      const connection = new HubConnectionBuilder()
        .withUrl(chatUrl)
        .configureLogging(LogLevel.Information)
        .build();

      const on = (event, handler) => connection.on(event, (...args) => {
        if (isActive()) handler(...args);
      });

      on("receiveMessage", (user, message, sentiment) => {
        const messageId = Date.now().toString();
        setMessages(messages => [...messages, {
          id: messageId,
          user,
          message,
          sentiment,
          reactions: [],
          isRead: false
        }]);
        console.log("New message sentiment:", sentiment);
      });

      on("joinedRoom", (room) => {
        console.log(`Joined: ${room}`);
      });

      on("userTyping", (userName) => {
        setTypingUser(userName);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setTypingUser(''), 3000);
      });

      on("updateUserList", (users) => {
        setUsersOnline(users);
      });

      on("receiveHistory", (history) => {
        const formattedHistory = history.map(m => ({
          id: m.id,
          user: m.userName,
          message: m.message,
          sentiment: m.sentiment,
          reactions: [],
          isRead: true,
          timestamp: m.timestamp
        }));
        setMessages(formattedHistory);
      });

      on("receiveReaction", (messageId, reactionType, userName) => {
        setMessages(prev => prev.map(m =>
          m.id === messageId
            ? { ...m, reactions: [...m.reactions, { type: reactionType, user: userName }] }
            : m
        ));
      });

      on("notifyMessageRead", (messageId) => {
        setMessages(prev => prev.map(m => m.id === messageId ? { ...m, isRead: true } : m));
      });

      return connection;
    };

    setUser(user);
    setRoom(room);
    session.current = createChatSession(build, { UserName: user, Room: room },
      (state, number, hub) => {
        setStatus(state);
        setAttempt(number);
        setConnection(hub ?? null);
        if (hub) setInRoom(true);
      });
    session.current.start();
  };

  const sendMessage = async message => {
    if (!connection) return false;
    try {
      await connection.invoke("SendMessage", message);
      return true;
    } catch (error) {
      console.warn(error);
      return false;
    }
  };

  const sendTyping = async () => {
    try {
      if (connection) {
        await connection.invoke("SendTypingNotification", room, user);
      }
    } catch (e) {
      console.log(e);
    }
  };

  const sendReaction = async (messageId, type) => {
    try {
      await connection.invoke("SendReaction", room, messageId, type);
    } catch (e) {
      console.log(e);
    }
  };

  const markAsRead = async (messageId) => {
    try {
      await connection.invoke("MessageRead", room, messageId);
    } catch (e) {
      console.log(e);
    }
  };

  const closeConnection = () => {
    session.current?.stop();
    session.current = null;
    clearTimeout(typingTimeoutRef.current);
    setTypingUser('');
    setStatus('');
    setInRoom(false);
    setConnection(null);
    setMessages([]);
    setUsersOnline([]);
  };

  const notice = status && status !== 'ready' && (
    <div role="status" className="bg-amber-50 text-amber-900 p-3 text-sm text-center">
      {status === 'failed' ? (
        <>Unable to connect. <button className="underline" onClick={() => session.current.start()}>Try again</button></>
      ) : (
        <>{status === 'joining' ? 'Loading room' : status === 'retrying' ? 'Retrying' : 'Connecting'}… (attempt {attempt})</>
      )}
      {!inRoom && <button className="ml-3 underline" onClick={closeConnection}>Cancel</button>}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      {!inRoom ? (
        <Lobby joinChat={joinChat} notice={notice} busy={!!status} />
      ) : (
        <ChatRoom
          notice={notice}
          connected={!!connection}
          messages={messages}
          sendMessage={sendMessage}
          sendTyping={sendTyping}
          sendReaction={sendReaction}
          markAsRead={markAsRead}
          typingUser={typingUser}
          usersOnline={usersOnline}
          closeConnection={closeConnection}
          room={room}
          user={user}
        />
      )}
    </div>
  );
};

const Lobby = ({ joinChat, notice, busy }) => {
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

const ChatRoom = ({
  messages, sendMessage, sendTyping, sendReaction, markAsRead,
  notice, connected, typingUser, usersOnline, closeConnection, room, user: currentUser
}) => {
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  const getSentimentStyles = (m) => {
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
    <div className="bg-white w-full max-w-4xl h-[700px] rounded-2xl shadow-2xl flex overflow-hidden">
      <div className="w-1/4 bg-gray-800 text-white p-4 hidden md:flex flex-col">
        <h3 className="font-bold mb-4 border-b border-gray-700 pb-2">Online ({usersOnline.length})</h3>
        <ul className="space-y-2 overflow-y-auto">
          {usersOnline.map((u, i) => (
            <li key={i} className="flex items-center gap-2 text-sm">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span> {u}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="bg-blue-600 p-4 text-white flex justify-between items-center">
          <div>
            <h2 className="font-bold">Room: {room}</h2>
            <p className="text-xs opacity-80">Logged in as: {currentUser}</p>
          </div>
          <button onClick={closeConnection} className="bg-red-500 hover:bg-red-600 px-4 py-1 rounded-lg text-sm transition">Logout</button>
        </div>

        {notice}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50">
          {messages.map((m, index) => (
            <div
              key={index}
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
          ))}
          {typingUser && (
            <div className="text-xs text-gray-400 italic animate-pulse">
              {typingUser} is typing...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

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
      </div>
    </div>
  );
};

export default App;
