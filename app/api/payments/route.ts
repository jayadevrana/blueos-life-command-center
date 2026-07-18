import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() { return NextResponse.json({ payments: await prisma.payment.findMany({ include: { client: true, project: true } }) }); }
export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.clientId || !b.amount) return NextResponse.json({ ok: false, error: 'clientId and amount required' }, { status: 400 });
  const p = await prisma.payment.create({ data: {
    clientId: b.clientId, projectId: b.projectId || null,
    amount: Number(b.amount), currency: b.currency || 'INR',
    dueDate: b.dueDate ? new Date(b.dueDate) : null,
    status: b.status || 'pending',
    amountReceived: Number(b.amountReceived) || 0,
    receivedAt: b.receivedAt ? new Date(b.receivedAt) : null,
    method: b.method || null, notes: b.notes || null,
  } });
  return NextResponse.json({ ok: true, payment: p });
}
