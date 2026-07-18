import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const b = await req.json();
  const date = b.date ? new Date(b.date) : new Date();
  date.setHours(0, 0, 0, 0);
  const data: any = {
    wakeActual: b.wakeActual || null, sleepActual: b.sleepActual || null,
    deepWorkHrs: b.deepWorkHrs ?? null, mood: b.mood || null, energy: b.energy ?? null,
    notes: b.notes || null, wentWell: b.wentWell || null, slipped: b.slipped || null,
  };
  const log = await prisma.dailyLog.upsert({ where: { date }, create: { date, ...data }, update: data });
  return NextResponse.json({ ok: true, log });
}
