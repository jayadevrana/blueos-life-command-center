import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() { return NextResponse.json({ goals: await prisma.goal.findMany() }); }
export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.title) return NextResponse.json({ ok: false, error: 'title required' }, { status: 400 });
  const g = await prisma.goal.create({
    data: {
      title: b.title, description: b.description || null,
      category: b.category || 'personal', type: b.type || 'short_term',
      targetDate: b.targetDate ? new Date(b.targetDate) : null,
      progress: b.progress ?? 0, status: b.status || 'active', notes: b.notes || null,
    },
  });
  return NextResponse.json({ ok: true, goal: g });
}
