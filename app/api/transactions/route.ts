import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() { return NextResponse.json({ transactions: await prisma.transaction.findMany({ orderBy: { date: 'desc' } }) }); }
export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.amount || !b.type) return NextResponse.json({ ok: false, error: 'type and amount required' }, { status: 400 });
  const t = await prisma.transaction.create({ data: {
    type: b.type, amount: Number(b.amount), currency: b.currency || 'INR',
    category: b.category || null, date: b.date ? new Date(b.date) : new Date(),
    method: b.method || null, clientId: b.clientId || null, projectId: b.projectId || null,
    notes: b.notes || null,
  } });
  return NextResponse.json({ ok: true, transaction: t });
}
