import { Topbar } from '@/components/Topbar';
import { Card, StatCard } from '@/components/Card';
import { prisma } from '@/lib/db';
import { FinanceClient } from './FinanceClient';

export const dynamic = 'force-dynamic';

function monthStart() { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; }

export default async function FinancePage() {
  const start = monthStart();
  const [transactions, income, expense, pendings, byClient] = await Promise.all([
    prisma.transaction.findMany({ orderBy: { date: 'desc' }, take: 200 }),
    prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'income', date: { gte: start } } }),
    prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'expense', date: { gte: start } } }),
    prisma.payment.findMany({ where: { status: { in: ['pending','partially_received','overdue'] } }, include: { client: true } }),
    prisma.transaction.groupBy({ by: ['clientId'], _sum: { amount: true }, where: { type: 'income', date: { gte: start } } }),
  ]);
  const clients = await prisma.client.findMany({ where: { id: { in: byClient.map((b) => b.clientId).filter(Boolean) as string[] } }, select: { id: true, name: true } });
  const cmap = Object.fromEntries(clients.map((c) => [c.id, c.name]));
  const pendingTotal = pendings.reduce((s, p) => s + (p.amount - p.amountReceived), 0);
  const inSum = income._sum.amount || 0;
  const exSum = expense._sum.amount || 0;
  return (
    <>
      <Topbar title="Finance" />
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Income (month)" value={`₹${inSum.toLocaleString('en-IN')}`} tone="ok" />
          <StatCard label="Expenses (month)" value={`₹${exSum.toLocaleString('en-IN')}`} tone="bad" />
          <StatCard label="Net" value={`₹${(inSum - exSum).toLocaleString('en-IN')}`} tone={inSum - exSum >= 0 ? 'ok' : 'bad'} />
          <StatCard label="Pending invoices" value={`₹${pendingTotal.toLocaleString('en-IN')}`} tone="warn" hint={`${pendings.length} invoice(s)`} />
        </div>

        <Card title="Revenue by client (this month)">
          {byClient.length === 0 ? <div className="text-sm text-text-dim italic">No income logged this month.</div> : (
            <ul className="space-y-2">
              {byClient.sort((a, b) => (b._sum.amount || 0) - (a._sum.amount || 0)).map((b) => (
                <li key={b.clientId || 'na'} className="flex items-center justify-between bg-bg-soft px-3 py-2 rounded border border-border">
                  <span>{b.clientId ? cmap[b.clientId] : 'Unassigned'}</span>
                  <span className="font-mono">₹{(b._sum.amount || 0).toLocaleString('en-IN')}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Transactions">
          <FinanceClient initial={transactions} />
        </Card>
      </div>
    </>
  );
}
