import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

function csv(v: any) { if (v == null) return ''; const s = String(v).replaceAll('"', '""'); return /[",\n]/.test(s) ? `"${s}"` : s; }

export async function GET() {
  const rows = await prisma.payment.findMany({ include: { client: true, project: true } });
  const header = ['id','client','project','amount','currency','status','dueDate','amountReceived','receivedAt','method','notes'];
  const out = [header.join(',')].concat(rows.map((r: any) => [r.id, r.client?.name, r.project?.name, r.amount, r.currency, r.status, r.dueDate?.toISOString() || '', r.amountReceived, r.receivedAt?.toISOString() || '', r.method, r.notes].map(csv).join(','))).join('\n');
  return new NextResponse(out, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="payments.csv"' } });
}
