import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const b = await req.json();
  const data: any = {};
  for (const k of ['status','method','notes','currency','clientId','projectId']) if (b[k] !== undefined) data[k] = b[k] || null;
  if (b.amount !== undefined) data.amount = Number(b.amount);
  if (b.amountReceived !== undefined) data.amountReceived = Number(b.amountReceived);
  if (b.dueDate !== undefined) data.dueDate = b.dueDate ? new Date(b.dueDate) : null;
  if (b.receivedAt !== undefined) data.receivedAt = b.receivedAt ? new Date(b.receivedAt) : null;
  if (b.status === 'received' && data.receivedAt === undefined) data.receivedAt = new Date();
  if (b.status === 'received' && data.amountReceived === undefined) {
    const p = await prisma.payment.findUnique({ where: { id: params.id } });
    if (p) data.amountReceived = p.amount;
  }
  const p = await prisma.payment.update({ where: { id: params.id }, data });

  // Auto-log income transaction when fully received
  if (b.status === 'received') {
    const fresh = await prisma.payment.findUnique({ where: { id: params.id }, include: { client: true } });
    if (fresh) {
      await prisma.transaction.create({ data: {
        type: 'income', amount: fresh.amount, currency: fresh.currency,
        category: 'freelance', clientId: fresh.clientId, projectId: fresh.projectId || null,
        notes: `Payment received: ${fresh.client?.name}`,
      } }).catch(() => {});
    }
  }
  return NextResponse.json({ ok: true, payment: p });
}
export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.payment.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
