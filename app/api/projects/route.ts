import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() { return NextResponse.json({ projects: await prisma.project.findMany({ include: { client: true } }) }); }
export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.name || !b.clientId) return NextResponse.json({ ok: false, error: 'name and clientId required' }, { status: 400 });
  const p = await prisma.project.create({ data: {
    clientId: b.clientId, name: b.name, description: b.description || null,
    startDate: b.startDate ? new Date(b.startDate) : null,
    deadline: b.deadline ? new Date(b.deadline) : null,
    status: b.status || 'active', value: Number(b.value) || 0, currency: b.currency || 'INR',
    notes: b.notes || null,
  } });
  return NextResponse.json({ ok: true, project: p });
}
