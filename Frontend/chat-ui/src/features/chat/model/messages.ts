import type { ChatMessage, MessageAction } from './types'

type Timeline = { deleted: ReadonlySet<number>; order: number[]; items: Record<number, ChatMessage> }
export const emptyTimeline: Timeline = { order: [], items: {}, deleted: new Set() }

export function messagesReducer(state: Timeline, action: MessageAction): Timeline {
  if (action.type === 'clear') return emptyTimeline
  if (action.type === 'deleted') {
    const deleted = new Set(state.deleted).add(action.id)
    const items = { ...state.items }
    delete items[action.id]
    for (const m of Object.values(items)) {
      if (m.replyToId === action.id) items[m.id] = { ...m, quote: null, quoteUser: null }
    }
    return { deleted, items, order: state.order.filter(id => id !== action.id) }
  }
  if (action.type === 'history') {
    // Retain events delivered between joining the group and receiving the SQL snapshot.
    const ids = new Set(action.history.map(m => m.id).filter(id => !state.deleted.has(id)))
    const order = [...ids, ...state.order.filter(id => !ids.has(id))]
    return messagesReducer({ ...state, order }, { type: 'cache', items: action.history })
  }
  const items = { ...state.items }
  for (const item of action.type === 'cache' ? action.items : [action.item]) {
    if (state.deleted.has(item.id) || items[item.id]?.revision > item.revision) continue
    items[item.id] = item.replyToId && state.deleted.has(item.replyToId)
      ? { ...item, quote: null, quoteUser: null } : item
  }
  const order = action.type === 'received' && !state.deleted.has(action.item.id) && !state.order.includes(action.item.id)
    ? [...state.order, action.item.id] : state.order
  return { items, order, deleted: state.deleted }
}
