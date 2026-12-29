import type { ChatHandlers } from './contracts'
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'

export const chatUrl = import.meta.env.VITE_CHAT_URL || "https://ishowchat-api-zakhar-d0bjfwahcfc6adfs.polandcentral-01.azurewebsites.net/chat";

export function warmUpChat() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  fetch(new URL('/health/ready', chatUrl), {
    signal: controller.signal,
    cache: 'no-store',
  }).catch(() => {
    // Joining has its own retries if the warm-up request fails.
  }).finally(() => clearTimeout(timer))
  return () => controller.abort()
}

export function buildChatHub(isActive: () => boolean, handlers: ChatHandlers, token: string) {
  const connection = new HubConnectionBuilder()
    .withUrl(chatUrl, { accessTokenFactory: () => token })
    .configureLogging(LogLevel.Information)
    .build()

  function subscribe<Args extends unknown[]>(event: string, handler: (...args: Args) => void) {
    connection.on(event, (...args: Args) => {
      if (isActive()) handler(...args)
    })
  }
  for (const [event, handler] of Object.entries(handlers)) {
    subscribe(event, handler)
  }
  return connection
}
