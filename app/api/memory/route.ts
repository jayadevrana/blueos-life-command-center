import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() { return NextResponse.json({ memories: await prisma.memory.findMany() }); }
export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.value) return NextResponse.json({ ok: false, error: 'value required' }, { status: 400 });
  const m = await prisma.memory.create({ data: {
    kind: b.kind || 'fact', key: b.key || null, value: b.value,
    weight: b.weight ?? 5, pinned: !!b.pinned,
  } });
  return NextResponse.json({ ok: true, memory: m });
}
