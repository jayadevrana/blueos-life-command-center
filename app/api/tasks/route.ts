import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const tasks = await prisma.task.findMany({ orderBy: [{ status: 'asc' }, { dueAt: 'asc' }] });
  return NextResponse.json({ tasks });
}

export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.title) return NextResponse.json({ ok: false, error: 'title required' }, { status: 400 });
  const t = await prisma.task.create({
    data: {
      title: b.title,
      description: b.description || null,
      dueAt: b.dueAt ? new Date(b.dueAt) : null,
      reminderAt: b.reminderAt ? new Date(b.reminderAt) : null,
      priority: b.priority || 'medium',
      status: b.status || 'todo',
      category: b.category || null,
      goalId: b.goalId || null,
      projectId: b.projectId || null,
      clientId: b.clientId || null,
      recurring: b.recurring || null,
      notes: b.notes || null,
    },
  });
  return NextResponse.json({ ok: true, task: t });
}
