import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

function csvEscape(v: any) { if (v == null) return ''; const s = String(v).replaceAll('"', '""'); return /[",\n]/.test(s) ? `"${s}"` : s; }

export async function GET() {
  const rows = await prisma.transaction.findMany({ orderBy: { date: 'desc' } });
  const header = ['id','date','type','amount','currency','category','method','clientId','projectId','notes'];
  const out = [header.join(',')].concat(rows.map((r) => [r.id, r.date.toISOString(), r.type, r.amount, r.currency, r.category, r.method, r.clientId, r.projectId, r.notes].map(csvEscape).join(','))).join('\n');
  return new NextResponse(out, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="transactions.csv"' } });
}
