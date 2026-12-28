export interface HistoryItem {
  id: number
  userName: string
  message: string
  sentiment: string | null
  timestamp: string
}

export interface Reaction {
  type: string
  user: string
}

export interface ChatMessage {
  id: string
  user: string
  message: string
  sentiment: string | null
  timestamp?: string
  reactions: Reaction[]
  isRead: boolean
}

export type MessageAction =
  | { type: 'history'; history: HistoryItem[] }
  | { type: 'received'; message: Omit<ChatMessage, 'isRead' | 'reactions'> }
  | { type: 'reaction'; id: string; reaction: Reaction }
  | { type: 'read'; id: string }
  | { type: 'clear' }

export type ConnectionStatus = '' | 'connecting' | 'joining' | 'ready' | 'retrying' | 'failed'
