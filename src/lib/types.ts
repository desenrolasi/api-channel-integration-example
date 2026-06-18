export type MessageType = 'text' | 'image'

export type ChatMessage = {
  id: string
  from: 'user' | 'desenrola'
  type: MessageType
  text?: string
  imageUrl?: string
  messageId?: string
  externalMessageId?: string
  status?: string
  createdAt: number
}

export type CallbackPayload = {
  accountPublicId: string
  externalUserId: string
  type: MessageType
  text?: string
  imageUrl?: string
  messageId: string
}
