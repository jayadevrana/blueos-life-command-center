import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const b = await req.json();
  const data: any = {};
  for (const k of ['title','description','category','type','status','notes']) if (b[k] !== undefined) data[k] = b[k];
  if (b.progress !== undefined) data.progress = Math.max(0, Math.min(100, Number(b.progress)));
  if (b.targetDate !== undefined) data.targetDate = b.targetDate ? new Date(b.targetDate) : null;
  const g = await prisma.goal.update({ where: { id: params.id }, data });
  return NextResponse.json({ ok: true, goal: g });
}
export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.goal.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
