import type { ChatMessage, MessageAction } from './types'

type Timeline = { order: number[]; items: Record<number, ChatMessage> }
export const emptyTimeline: Timeline = { order: [], items: {} }

export function messagesReducer(state: Timeline, action: MessageAction): Timeline {
  if (action.type === 'clear') return emptyTimeline
  if (action.type === 'history') {
    // Retain events delivered between joining the group and receiving the SQL snapshot.
    const ids = new Set(action.history.map(m => m.id))
    const order = [...ids, ...state.order.filter(id => !ids.has(id))]
    return messagesReducer({ ...state, order }, { type: 'cache', items: action.history })
  }
  const items = { ...state.items }
  for (const item of action.type === 'cache' ? action.items : [action.item]) {
    if (!items[item.id] || item.revision >= items[item.id].revision) items[item.id] = item
  }
  const order = action.type === 'received' && !state.order.includes(action.item.id)
    ? [...state.order, action.item.id] : state.order
  return { items, order }
}
