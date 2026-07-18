import { NextResponse } from 'next/server';
import { buildMorningPlan } from '@/lib/reminders';
import { prisma } from '@/lib/db';

export async function POST() {
  const { message, usedAI } = await buildMorningPlan();
  await prisma.memory.create({ data: { kind: 'summary', key: 'plan-today', value: message, weight: 4 } }).catch(() => {});
  await prisma.chatMessage.create({ data: { role: 'assistant', content: `Today's plan:\n\n${message}` } });
  return NextResponse.json({ ok: true, message, usedAI });
}
