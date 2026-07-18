import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

function csv(v: any) { if (v == null) return ''; const s = String(v).replaceAll('"', '""'); return /[",\n]/.test(s) ? `"${s}"` : s; }

export async function GET() {
  const rows = await prisma.task.findMany();
  const header = ['id','title','status','priority','dueAt','completedAt','category','goalId','projectId','clientId','notes'];
  const out = [header.join(',')].concat(rows.map((r) => [r.id, r.title, r.status, r.priority, r.dueAt?.toISOString() || '', r.completedAt?.toISOString() || '', r.category, r.goalId, r.projectId, r.clientId, r.notes].map(csv).join(','))).join('\n');
  return new NextResponse(out, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="tasks.csv"' } });
}
