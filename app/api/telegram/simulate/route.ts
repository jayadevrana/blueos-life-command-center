import { NextRequest, NextResponse } from 'next/server';
import { simulateIncoming } from '@/lib/telegram-listener';

export async function POST(req: NextRequest) {
  const { text } = await req.json();
  if (!text || typeof text !== 'string') return NextResponse.json({ ok: false, error: 'text required' }, { status: 400 });
  const r = await simulateIncoming(text);
  return NextResponse.json(r);
}
