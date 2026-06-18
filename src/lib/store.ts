import type { ChatMessage } from './types'

const conversations = new Map<string, ChatMessage[]>()

export function appendMessage(externalUserId: string, message: ChatMessage): void {
  const list = conversations.get(externalUserId) ?? []
  list.push(message)
  conversations.set(externalUserId, list)
}

export function getMessages(externalUserId: string): ChatMessage[] {
  return conversations.get(externalUserId) ?? []
}
