import type { ChatMessage, MessageAction } from './types'

export function messagesReducer(messages: ChatMessage[], action: MessageAction): ChatMessage[] {
  switch (action.type) {
    case 'history':
      return action.history.map(({ id, userName, message, sentiment, timestamp }) => ({
        id: String(id), user: userName, message, sentiment, timestamp, reactions: [], isRead: true,
      }))
    case 'received':
      return [...messages, { ...action.message, reactions: [], isRead: false }]
    case 'reaction':
      return messages.map(item => item.id === String(action.id)
        ? { ...item, reactions: [...item.reactions, action.reaction] }
        : item)
    case 'read':
      return messages.map(item => item.id === String(action.id) ? { ...item, isRead: true } : item)
    case 'clear':
      return []
    default:
      throw new Error('Unknown message action')
  }
}
