# IShowChat frontend

Run these commands from `Frontend/chat-ui` using Node.js 24.

```sh
npm ci
npm run dev
```

The default Vite address is http://localhost:5173. The app uses the shared Azure API. Opening the page requests /health/ready and joining a room is visible to other participants.

## Architecture

The React app uses strict TypeScript. Files with JSX use the .tsx extension. The message types and reducer actions live in features/chat/model/types.ts. SignalR contracts in features/chat/services/contracts.ts must match the C# hub. Type checking does not validate JSON at runtime.

App.tsx switches between the lobby and the chat room. The feature folders own the following responsibilities.

| Module | Responsibility |
| --- | --- |
| features/lobby/Lobby.tsx | Name and room inputs |
| features/chat/components | Room layout, participants, message list, bubbles, composer and connection notices |
| features/chat/hooks/useChat.ts | Room identity, online users, typing timeout, chat commands and incoming events |
| features/chat/hooks/useSignalR.ts | React lifecycle, connection state, manual retries and hub invocation |
| features/chat/services/chatHub.ts | Azure URL, warm-up request, SignalR client and listener registration |
| features/chat/services/chatSession.ts | Connection attempts, timeout, backoff and rejoining the room |
| features/chat/model/messages.ts | Pure reducer for history, live messages, reactions and read receipts |

The composer owns the draft. The room stays mounted while reconnecting. A successful send clears only the submitted draft. Leaving the room stops the session and clears chat state.

SignalR uses persisted message IDs and revision numbers. A guest identity belongs to this browser, display name and room. The first visible read by another guest sets the read receipt. Replies retain the quoted text as it was sent. Search pages contain up to 50 results.

Attachments use the session ticket from SignalR. The browser sends that ticket in the X-Chat-Session header for upload and download. Never put it in a URL. The upload limit is 5 MiB per file. Rooms are open to anyone who knows their name.

## Checks

Run `npm run typecheck` to check src without bundling. The build also runs this check before Vite. Run `npm run lint`, `npm test` and `npm run build`. The tests use Node's test runner and do not need Azure credentials.
