import type { HistoryItem } from '../model/types'

export interface JoinRequest {
  UserName: string
  Room: string
}

// Server-to-client events from IChatClient.
export interface ChatHandlers {
  receiveHistory: (history: HistoryItem[]) => void
  receiveMessage: (user: string, message: string, sentiment: string, timestamp?: string | null) => void
  receiveReaction: (id: string, type: string, user: string) => void
  notifyMessageRead: (id: string) => void
  updateUserList: (users: string[]) => void
  userTyping: (user: string) => void
  joinedRoom: (room: string) => void
}

// Commands available once JoinRoom has completed.
export interface ChatCommands {
  SendMessage: [message: string]
  SendTypingNotification: [room: string, user: string]
  SendReaction: [room: string, messageId: string, type: string]
  MessageRead: [room: string, messageId: string]
}
