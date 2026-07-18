import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const b = await req.json();
  const data: any = {};
  for (const k of ['name','description','status','currency','notes','clientId']) if (b[k] !== undefined) data[k] = b[k];
  if (b.value !== undefined) data.value = Number(b.value) || 0;
  if (b.deadline !== undefined) data.deadline = b.deadline ? new Date(b.deadline) : null;
  if (b.startDate !== undefined) data.startDate = b.startDate ? new Date(b.startDate) : null;
  const p = await prisma.project.update({ where: { id: params.id }, data });
  return NextResponse.json({ ok: true, project: p });
}
export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.project.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
