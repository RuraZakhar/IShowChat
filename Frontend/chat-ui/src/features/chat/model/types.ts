export interface Reaction {
  actor: string
  type: string
  user: string
}

export interface ChatMessage {
  id: number
  authorId: string | null
  userName: string
  message: string
  sentiment: string | null
  timestamp?: string
  reactions: Reaction[]
  isRead: boolean
  edited: boolean
  isPinned: boolean
  revision: number
  replyToId?: number
  quote?: string | null
  quoteUser?: string | null
  fileName?: string
  fileSize?: number
  imageType?: string
}

export type DraftTarget = { kind: 'reply' | 'edit'; item: ChatMessage }
export type MessageAction =
  | { type: 'history'; history: ChatMessage[] }
  | { type: 'received' | 'changed'; item: ChatMessage }
  | { type: 'cache'; items: ChatMessage[] }
  | { type: 'deleted'; id: number }
  | { type: 'clear' }

export type ConnectionStatus = '' | 'connecting' | 'joining' | 'ready' | 'retrying' | 'failed'
