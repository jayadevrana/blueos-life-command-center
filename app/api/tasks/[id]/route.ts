import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const b = await req.json();
  const data: any = {};
  for (const k of ['title','description','priority','status','category','goalId','projectId','clientId','recurring','notes']) {
    if (b[k] !== undefined) data[k] = b[k] || null;
  }
  if (b.dueAt !== undefined) data.dueAt = b.dueAt ? new Date(b.dueAt) : null;
  if (b.reminderAt !== undefined) data.reminderAt = b.reminderAt ? new Date(b.reminderAt) : null;
  if (b.status === 'done') data.completedAt = new Date();
  if (b.status && b.status !== 'done') data.completedAt = null;
  const t = await prisma.task.update({ where: { id: params.id }, data });
  return NextResponse.json({ ok: true, task: t });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  await prisma.task.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
