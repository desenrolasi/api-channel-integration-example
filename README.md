# API de Conversa — App de exemplo (Next.js)

App de demonstração que integra um aplicativo de terceiro ao **canal API de
Conversa da Desenrola**. Mostra os dois lados da integração:

- **Envio** (seu app → Desenrola): texto, imagem por URL e imagem por arquivo.
- **Recebimento** (Desenrola → seu app): callback assinado com **HMAC-SHA256**,
  validado antes de exibir a resposta.

A UI é um chat simples. Cada navegador recebe um `externalUserId` (UUID v4)
persistido no `localStorage` — ele representa o usuário final do seu app.

> ⚠️ O armazenamento de mensagens é **em memória** (`src/lib/store.ts`), só pra
> demo. Reiniciar o servidor zera a conversa. Em produção, persista no seu banco.

## Arquitetura

```
Navegador (Chat)
   │  POST /api/send            (texto / imagem por URL, JSON)
   │  POST /api/send-media      (imagem por arquivo, multipart)
   ▼
Route handlers (Next, server-side)  ── injetam x-channel-secret (env) ──►  Desenrola
   ▲                                                                         │
   │  GET /api/messages  (poll a cada 2s)                                    │ callback
   │                                                                         ▼
Navegador  ◄──────────  POST /api/callback  (valida X-Channel-Signature) ◄── Desenrola
```

O segredo **nunca** vai pro browser: o cliente do navegador chama as rotas
internas do Next, e só o servidor conhece `CHANNEL_SECRET`.

## Como rodar

```bash
cp .env.example .env.local   # preencha CHANNEL_SECRET e CHANNEL_CALLBACK_SECRET
npm install
npm run dev                  # http://localhost:3000
```

### Variáveis de ambiente

| Var | Para quê |
|-----|----------|
| `DESENROLA_API_URL` | Base da API (default `https://api.desenrolasi.com`) |
| `CHANNEL_ACCOUNT_ID` | `publicId` da conta API_CHANNEL (header `x-channel-account-id`) |
| `CHANNEL_SECRET` | Secret de autenticação do envio (header `x-channel-secret`) |
| `CHANNEL_CALLBACK_SECRET` | Secret **separado** pra validar a assinatura do callback |

## Recebendo respostas (callback)

A Desenrola entrega as respostas via `POST` na URL de callback configurada no
painel (`/contas-api` → aba **Callback**). Em desenvolvimento, exponha o
`localhost` com um túnel e aponte o callback pra ele:

```bash
# exemplos de túnel
cloudflared tunnel --url http://localhost:3000
# ou
ngrok http 3000
```

No painel, configure a URL de callback como `https://SEU-TUNEL/api/callback`.

A cada resposta, a Desenrola envia:

```http
POST /api/callback
Content-Type: application/json
X-Channel-Signature: <hex hmac-sha256 do corpo cru>

{
  "accountPublicId": "…",
  "externalUserId": "…",
  "type": "text" | "image",
  "text": "…",          // presente quando type=text
  "imageUrl": "…",       // presente quando type=image
  "messageId": "…"
}
```

A validação está em `src/app/api/callback/route.ts` + `src/lib/signature.ts`:
calcula `HMAC-SHA256(corpo_cru, CHANNEL_CALLBACK_SECRET)` em **hex** e compara
com `X-Channel-Signature` usando `timingSafeEqual`. Sem prefixo `sha256=`.

## Contrato da API (referência)

### Envio — texto / imagem por URL

```bash
curl -X POST https://api.desenrolasi.com/api-channel/inbound \
  -H "x-channel-account-id: $CHANNEL_ACCOUNT_ID" \
  -H "x-channel-secret: $CHANNEL_SECRET" \
  -H "content-type: application/json" \
  -d '{
    "externalUserId": "UUID-v4-do-usuario",
    "type": "text",
    "text": "Olá!",
    "externalMessageId": "id-no-seu-sistema"
  }'
# imagem por URL: "type": "image", "imageUrl": "https://…/foto.jpg"
```

### Envio — imagem por arquivo

```bash
curl -X POST https://api.desenrolasi.com/api-channel/inbound/media \
  -H "x-channel-account-id: $CHANNEL_ACCOUNT_ID" \
  -H "x-channel-secret: $CHANNEL_SECRET" \
  -F "externalUserId=UUID-v4-do-usuario" \
  -F "externalMessageId=id-no-seu-sistema" \
  -F "file=@/caminho/foto.png"
```

Resposta dos dois (HTTP 202):

```json
{ "status": "accepted", "messageId": "uuid-gerado-pela-desenrola" }
```

### IDs

- **`externalMessageId`** — você gera (id da mensagem no seu sistema). Opcional.
  Reenvie o mesmo valor em retries pra garantir **idempotência**.
- **`messageId`** — a Desenrola gera e devolve na resposta. Guarde pra rastreio.
  Não envie no request.

### Limites

- Texto: até **4096** caracteres.
- Imagem: até **5 MB**, apenas `image/jpeg` ou `image/png`.
- Rate limit: **5 requisições a cada 5s** por `(conta + externalUserId)` →
  `429` com header `Retry-After`.

## Estrutura

```
src/
├── app/
│   ├── api/
│   │   ├── send/route.ts        envio JSON (texto / imagem URL)
│   │   ├── send-media/route.ts  envio multipart (imagem arquivo)
│   │   ├── callback/route.ts    recebe e valida o callback assinado
│   │   └── messages/route.ts    poll da conversa pela UI
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/Chat.tsx          UI do chat
└── lib/
    ├── desenrola.ts             cliente da API (server-only, injeta o secret)
    ├── signature.ts             assina / valida HMAC-SHA256
    ├── store.ts                 store em memória (demo)
    └── types.ts
```
