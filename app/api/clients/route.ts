import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() { return NextResponse.json({ clients: await prisma.client.findMany({ orderBy: { name: 'asc' } }) }); }
export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.name) return NextResponse.json({ ok: false, error: 'name required' }, { status: 400 });
  const c = await prisma.client.create({ data: {
    name: b.name, email: b.email || null, phone: b.phone || null, telegram: b.telegram || null,
    company: b.company || null, status: b.status || 'active', notes: b.notes || null,
  } });
  return NextResponse.json({ ok: true, client: c });
}
