'use client'

import { useEffect, useRef, useState } from 'react'
import type { ChatMessage } from '@/lib/types'

const USER_ID_KEY = 'api-channel-demo:externalUserId'

function getOrCreateUserId(): string {
  let id = localStorage.getItem(USER_ID_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(USER_ID_KEY, id)
  }
  return id
}

export function Chat() {
  const [externalUserId, setExternalUserId] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setExternalUserId(getOrCreateUserId())
  }, [])

  useEffect(() => {
    if (!externalUserId) return
    let active = true
    const poll = async () => {
      try {
        const res = await fetch(`/api/messages?externalUserId=${externalUserId}`)
        const data = await res.json()
        if (active && Array.isArray(data.messages)) setMessages(data.messages)
      } catch {
        // silencioso: o poll tenta de novo no próximo tick
      }
    }
    poll()
    const timer = setInterval(poll, 2000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [externalUserId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendText = async () => {
    const value = text.trim()
    if (!value || sending) return
    setSending(true)
    setError(null)
    try {
      const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ externalUserId, type: 'text', text: value }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Falha ao enviar')
      setText('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  const handleSendFile = async (file: File) => {
    setSending(true)
    setError(null)
    try {
      const form = new FormData()
      form.append('externalUserId', externalUserId)
      form.append('file', file)
      const res = await fetch('/api/send-media', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Falha ao enviar imagem')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSending(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <section className="chat">
      <div className="chat-meta">
        <span className="chat-meta-label">externalUserId</span>
        <code>{externalUserId || '…'}</code>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <p className="chat-empty">Nenhuma mensagem ainda. Diga um oi 👋</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`bubble bubble-${m.from}`}>
            {m.type === 'image' && m.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.imageUrl} alt="imagem" className="bubble-image" />
            ) : null}
            {m.text ? <span className="bubble-text">{m.text}</span> : null}
            {m.messageId ? (
              <span className="bubble-id" title="messageId na Desenrola">
                {m.messageId.slice(0, 8)}
              </span>
            ) : null}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && <div className="chat-error">{error}</div>}

      <div className="chat-input">
        <button
          type="button"
          className="attach-btn"
          title="Enviar imagem (jpeg/png, até 5MB)"
          disabled={sending || !externalUserId}
          onClick={() => fileRef.current?.click()}
        >
          📎
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleSendFile(file)
          }}
        />
        <input
          type="text"
          value={text}
          placeholder="Digite uma mensagem…"
          disabled={sending || !externalUserId}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSendText()
          }}
        />
        <button
          type="button"
          className="send-btn"
          disabled={sending || !text.trim() || !externalUserId}
          onClick={handleSendText}
        >
          {sending ? '…' : 'Enviar'}
        </button>
      </div>
    </section>
  )
}
