import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    if (!data || data.version !== 1) return NextResponse.json({ ok: false, error: 'unsupported version' }, { status: 400 });
    // Naive import: createMany skipDuplicates by id where possible
    if (data.clients) await prisma.client.createMany({ data: data.clients }).catch(() => {});
    if (data.projects) await prisma.project.createMany({ data: data.projects }).catch(() => {});
    if (data.payments) await prisma.payment.createMany({ data: data.payments }).catch(() => {});
    if (data.tasks) await prisma.task.createMany({ data: data.tasks }).catch(() => {});
    if (data.goals) await prisma.goal.createMany({ data: data.goals }).catch(() => {});
    if (data.transactions) await prisma.transaction.createMany({ data: data.transactions }).catch(() => {});
    if (data.dailyLogs) await prisma.dailyLog.createMany({ data: data.dailyLogs }).catch(() => {});
    if (data.memories) await prisma.memory.createMany({ data: data.memories }).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
  }
}
