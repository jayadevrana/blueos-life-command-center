import { Topbar } from '@/components/Topbar';
import { Card, StatCard, Progress } from '@/components/Card';
import { StatusBadge, PriorityBadge } from '@/components/Badges';
import { prisma } from '@/lib/db';
import { todayISTBounds, fmtIST } from '@/lib/time';
import Link from 'next/link';
import { DashboardActions } from './_dashboard/DashboardActions';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { start, end } = todayISTBounds();
  const [
    settings, routine, todayTasks, overdueTasks, completedToday,
    deadlines, pendingPayments, goalsActive, recentLog,
  ] = await Promise.all([
    prisma.userSettings.findUnique({ where: { id: 1 } }),
    prisma.routineSettings.findUnique({ where: { id: 1 } }),
    prisma.task.findMany({ where: { dueAt: { gte: start, lte: end }, status: { in: ['todo', 'in_progress'] } }, orderBy: [{ priority: 'desc' }, { dueAt: 'asc' }] }),
    prisma.task.findMany({ where: { dueAt: { lt: start }, status: { in: ['todo', 'in_progress'] } }, orderBy: { dueAt: 'asc' }, take: 10 }),
    prisma.task.findMany({ where: { completedAt: { gte: start, lte: end } } }),
    prisma.project.findMany({ where: { deadline: { gte: start, lte: new Date(Date.now() + 7 * 86400000) }, status: { in: ['active', 'review', 'waiting_client'] } }, include: { client: true } }),
    prisma.payment.findMany({ where: { status: { in: ['pending', 'partially_received', 'overdue'] } }, include: { client: true }, orderBy: { dueDate: 'asc' }, take: 10 }),
    prisma.goal.findMany({ where: { status: 'active' } }),
    prisma.dailyLog.findFirst({ orderBy: { date: 'desc' } }),
  ]);

  const top3 = [...todayTasks].sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority)).slice(0, 3);
  const totalIncome = await prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'income', date: { gte: monthStart() } } });
  const totalExpense = await prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'expense', date: { gte: monthStart() } } });
  const pendingTotal = pendingPayments.reduce((s, p) => s + (p.amount - p.amountReceived), 0);

  return (
    <>
      <Topbar title={`Today — ${fmtIST(new Date(), 'EEE, dd MMM yyyy')}`} />
      <div className="p-6 space-y-6">
        <DashboardActions />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Wake target" value={routine?.wakeTarget || '06:30'} hint={recentLog?.wakeActual ? `Last: ${recentLog.wakeActual}` : 'Set in Routine'} />
          <StatCard label="Sleep target" value={routine?.sleepTarget || '23:00'} hint={recentLog?.sleepActual ? `Last: ${recentLog.sleepActual}` : 'Set in Routine'} />
          <StatCard label="Tasks done today" value={completedToday.length} tone="ok" hint={`${todayTasks.length} pending`} />
          <StatCard label="Pending payments" value={`₹${pendingTotal.toLocaleString('en-IN')}`} tone={pendingTotal > 0 ? 'warn' : 'ok'} hint={`${pendingPayments.length} invoice(s)`} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card title="Top 3 priorities" className="lg:col-span-2">
            {top3.length === 0 ? <Empty msg="Nothing scheduled for today. Add a task." /> : (
              <ul className="space-y-2">
                {top3.map((t) => (
                  <li key={t.id} className="flex items-center justify-between bg-bg-soft rounded-md px-3 py-2 border border-border">
                    <div>
                      <div className="font-medium">{t.title}</div>
                      <div className="text-xs text-text-dim">{t.dueAt ? fmtIST(t.dueAt, 'HH:mm') : '—'}</div>
                    </div>
                    <PriorityBadge value={t.priority} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Cash flow (this month)">
            <div className="text-xs text-text-dim">Income</div>
            <div className="text-2xl text-ok font-semibold">₹{(totalIncome._sum.amount || 0).toLocaleString('en-IN')}</div>
            <div className="text-xs text-text-dim mt-3">Expense</div>
            <div className="text-2xl text-bad font-semibold">₹{(totalExpense._sum.amount || 0).toLocaleString('en-IN')}</div>
            <div className="text-xs text-text-dim mt-3">Net</div>
            <div className="text-2xl font-semibold">₹{((totalIncome._sum.amount || 0) - (totalExpense._sum.amount || 0)).toLocaleString('en-IN')}</div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title={`Tasks due today (${todayTasks.length})`} action={<Link className="link text-xs" href="/tasks">View all →</Link>}>
            {todayTasks.length === 0 ? <Empty msg="Free day. Or add tasks." /> : <TaskList tasks={todayTasks} />}
          </Card>
          <Card title={`Overdue (${overdueTasks.length})`}>
            {overdueTasks.length === 0 ? <Empty msg="Nothing overdue. 🎉" /> : <TaskList tasks={overdueTasks} />}
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title={`Client deadlines next 7 days (${deadlines.length})`} action={<Link className="link text-xs" href="/projects">Projects →</Link>}>
            {deadlines.length === 0 ? <Empty msg="No imminent deadlines." /> : (
              <table className="table w-full">
                <thead><tr><th>Project</th><th>Client</th><th>Deadline</th><th>Status</th></tr></thead>
                <tbody>
                  {deadlines.map((p: any) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.client?.name}</td>
                      <td>{p.deadline ? fmtIST(p.deadline, 'dd MMM') : '—'}</td>
                      <td><StatusBadge value={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card title={`Payment reminders (${pendingPayments.length})`} action={<Link className="link text-xs" href="/payments">Payments →</Link>}>
            {pendingPayments.length === 0 ? <Empty msg="All clear." /> : (
              <table className="table w-full">
                <thead><tr><th>Client</th><th>Amount</th><th>Due</th><th>Status</th></tr></thead>
                <tbody>
                  {pendingPayments.map((p: any) => (
                    <tr key={p.id}>
                      <td>{p.client?.name}</td>
                      <td>{p.currency} {p.amount.toLocaleString('en-IN')}</td>
                      <td>{p.dueDate ? fmtIST(p.dueDate, 'dd MMM') : '—'}</td>
                      <td><StatusBadge value={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>

        <Card title={`Active goals (${goalsActive.length})`} action={<Link className="link text-xs" href="/goals">Goals →</Link>}>
          {goalsActive.length === 0 ? <Empty msg="Set a few goals to see progress." /> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {goalsActive.map((g) => (
                <div key={g.id} className="bg-bg-soft rounded-md p-3 border border-border">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{g.title}</div>
                    <span className="text-xs text-text-dim">{g.type === 'long_term' ? 'Long' : 'Short'} • {g.category}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex-1"><Progress value={g.progress} /></div>
                    <div className="text-xs w-10 text-right">{g.progress}%</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function priorityRank(p: string) { return ({ urgent: 4, high: 3, medium: 2, low: 1 } as any)[p] || 0; }
function monthStart() { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; }

function TaskList({ tasks }: { tasks: any[] }) {
  return (
    <ul className="space-y-2">
      {tasks.map((t) => (
        <li key={t.id} className="flex items-center justify-between bg-bg-soft rounded-md px-3 py-2 border border-border">
          <div className="min-w-0">
            <div className="font-medium truncate">{t.title}</div>
            <div className="text-xs text-text-dim">{t.dueAt ? fmtIST(t.dueAt, 'dd MMM HH:mm') : '—'}</div>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge value={t.priority} />
            <StatusBadge value={t.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Empty({ msg }: { msg: string }) {
  return <div className="text-sm text-text-dim italic py-3">{msg}</div>;
}
