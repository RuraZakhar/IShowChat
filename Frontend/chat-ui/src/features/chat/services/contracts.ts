import type { ChatMessage } from '../model/types'

export interface JoinRequest {
  UserName: string
  Room: string
  GuestKey: string
}

export interface ChatHandlers {
  sessionReady: (actor: string, ticket: string) => void
  receiveHistory: (history: ChatMessage[]) => void
  receiveMessage: (user: string, message: string, sentiment: string, timestamp?: string, item?: ChatMessage) => void
  messageDeleted: (id: number) => void
  messageChanged: (item: ChatMessage) => void
  updateUserList: (users: string[]) => void
  userTyping: (user: string) => void
  joinedRoom: (room: string) => void
}

export interface ChatCommands {
  PostMessage: [message: string, reply: number | null]
  DeleteMessage: [id: number]
  EditMessage: [id: number, text: string]
  PinMessage: [id: number, pinned: boolean]
  SendTypingNotification: [room: string, user: string]
  SendReaction: [room: string, messageId: string, type: string]
  MessageRead: [room: string, messageId: string]
}
