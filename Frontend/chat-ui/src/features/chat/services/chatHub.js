import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'

const chatUrl = "https://ishowchat-api-zakhar-d0bjfwahcfc6adfs.polandcentral-01.azurewebsites.net/chat";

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

export function buildChatHub(isActive, handlers) {
  const connection = new HubConnectionBuilder()
    .withUrl(chatUrl)
    .configureLogging(LogLevel.Information)
    .build()

  for (const [event, handler] of Object.entries(handlers)) {
    connection.on(event, (...args) => {
      if (isActive()) handler(...args)
    })
  }
  return connection
}
