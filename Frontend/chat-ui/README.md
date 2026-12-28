# IShowChat frontend

Run these commands from `Frontend/chat-ui` using Node.js 24.

```sh
npm ci
npm run dev
```

The default Vite address is http://localhost:5173. The app uses the shared Azure API. Opening the page requests /health/ready and joining a room is visible to other participants.

## Architecture

App.jsx switches between the lobby and the chat room. The feature folders own the following responsibilities.

| Module | Responsibility |
| --- | --- |
| features/lobby/Lobby.jsx | Name and room inputs |
| features/chat/components | Room layout, participants, message list, bubbles, composer and connection notices |
| features/chat/hooks/useChat.js | Room identity, online users, typing timeout, chat commands and incoming events |
| features/chat/hooks/useSignalR.js | React lifecycle, connection state, manual retries and hub invocation |
| features/chat/services/chatHub.js | Azure URL, warm-up request, SignalR client and listener registration |
| features/chat/services/chatSession.js | Connection attempts, timeout, backoff and rejoining the room |
| features/chat/model/messages.js | Pure reducer for history, live messages, reactions and read receipts |

The composer owns the draft. The room stays mounted while reconnecting. A successful send clears only the submitted draft. Leaving the room stops the session and clears chat state.

Live messages still lack a shared server ID. Cross-client reactions and read receipts need an API change to use the persisted message ID.

## Checks

Run `npm run lint`, `npm test` and `npm run build`. The tests use Node's test runner and do not need Azure credentials.
