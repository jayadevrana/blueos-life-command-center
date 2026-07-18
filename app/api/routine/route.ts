import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const r = await prisma.routineSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  return NextResponse.json({ routine: r });
}
export async function PATCH(req: NextRequest) {
  const b = await req.json();
  const data: any = {};
  for (const k of ['wakeTarget','sleepTarget','workStart','workEnd','breakPrefs','morningRoutine','nightRoutine']) if (b[k] !== undefined) data[k] = b[k];
  const r = await prisma.routineSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  return NextResponse.json({ ok: true, routine: r });
}
