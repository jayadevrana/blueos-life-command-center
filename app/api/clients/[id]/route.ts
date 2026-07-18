import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const b = await req.json();
  const data: any = {};
  for (const k of ['name','email','phone','telegram','company','status','notes']) if (b[k] !== undefined) data[k] = b[k] || null;
  const c = await prisma.client.update({ where: { id: params.id }, data });
  return NextResponse.json({ ok: true, client: c });
}
export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.client.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
