import { NextResponse } from 'next/server';
import { sendTelegram } from '@/lib/telegram';
import { fmtIST } from '@/lib/time';

export async function POST() {
  const r = await sendTelegram(`✅ *BlueOS test message* — ${fmtIST(new Date())} IST. If you see this, Telegram is wired up correctly.`, 'test');
  return NextResponse.json(r);
}
