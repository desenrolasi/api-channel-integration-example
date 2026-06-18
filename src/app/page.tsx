import { Chat } from '@/components/Chat'

export default function Home() {
  return (
    <main className="page">
      <header className="page-header">
        <h1>API de Conversa — Demo</h1>
        <p>
          App de exemplo integrando ao canal de atendimento da Desenrola. As
          mensagens que você envia vão pra Desenrola; as respostas chegam pelo
          callback assinado e aparecem aqui.
        </p>
      </header>
      <Chat />
    </main>
  )
}
