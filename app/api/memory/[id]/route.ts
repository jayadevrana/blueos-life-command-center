import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const b = await req.json();
  const data: any = {};
  for (const k of ['kind','key','value']) if (b[k] !== undefined) data[k] = b[k];
  if (b.weight !== undefined) data.weight = Number(b.weight);
  if (b.pinned !== undefined) data.pinned = !!b.pinned;
  const m = await prisma.memory.update({ where: { id: params.id }, data });
  return NextResponse.json({ ok: true, memory: m });
}
export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.memory.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
