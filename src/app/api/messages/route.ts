import { NextRequest, NextResponse } from 'next/server'
import { getMessages } from '@/lib/store'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const externalUserId = req.nextUrl.searchParams.get('externalUserId')
  if (!externalUserId) {
    return NextResponse.json({ error: 'externalUserId obrigatório' }, { status: 400 })
  }
  return NextResponse.json({ messages: getMessages(externalUserId) })
}
