import { prisma } from './db';

export async function listMemories() {
  return prisma.memory.findMany({ orderBy: [{ pinned: 'desc' }, { weight: 'desc' }, { updatedAt: 'desc' }] });
}

export async function topMemories(limit = 30) {
  return prisma.memory.findMany({
    orderBy: [{ pinned: 'desc' }, { weight: 'desc' }, { updatedAt: 'desc' }],
    take: limit,
  });
}

export async function buildContextSummary() {
  const [tasks, goals, clients, projects, payments, logs, mem, settings, routine] = await Promise.all([
    prisma.task.findMany({ where: { status: { in: ['todo', 'in_progress'] } }, orderBy: [{ priority: 'desc' }, { dueAt: 'asc' }], take: 50 }),
    prisma.goal.findMany({ where: { status: 'active' }, orderBy: { updatedAt: 'desc' }, take: 20 }),
    prisma.client.findMany({ where: { status: { in: ['active', 'lead'] } }, take: 20 }),
    prisma.project.findMany({ where: { status: { in: ['active', 'waiting_client', 'review', 'lead'] } }, include: { client: true }, take: 20 }),
    prisma.payment.findMany({ where: { status: { in: ['pending', 'partially_received', 'overdue'] } }, include: { client: true }, take: 30 }),
    prisma.dailyLog.findMany({ orderBy: { date: 'desc' }, take: 5 }),
    topMemories(40),
    prisma.userSettings.findUnique({ where: { id: 1 } }),
    prisma.routineSettings.findUnique({ where: { id: 1 } }),
  ]);
  return { tasks, goals, clients, projects, payments, logs, memories: mem, settings, routine };
}

export async function summarizeContext(): Promise<string> {
  const ctx = await buildContextSummary();
  const lines: string[] = [];
  lines.push(`# Operator: ${ctx.settings?.displayName || 'Operator'} | TZ: ${ctx.settings?.timezone || 'Asia/Kolkata'}`);
  if (ctx.routine) {
    lines.push(`Routine: wake ${ctx.routine.wakeTarget}, sleep ${ctx.routine.sleepTarget}, work ${ctx.routine.workStart}-${ctx.routine.workEnd}`);
  }
  if (ctx.memories.length) {
    lines.push(`\n## Memories (top ${ctx.memories.length})`);
    ctx.memories.forEach((m) => lines.push(`- [${m.kind}${m.pinned ? '/pinned' : ''}|w${m.weight}] ${m.key ? m.key + ': ' : ''}${m.value}`));
  }
  if (ctx.goals.length) {
    lines.push(`\n## Active goals`);
    ctx.goals.forEach((g) => lines.push(`- (${g.type}/${g.category}) ${g.title} — ${g.progress}% — target ${g.targetDate ? g.targetDate.toISOString().slice(0, 10) : 'none'}`));
  }
  if (ctx.projects.length) {
    lines.push(`\n## Projects`);
    ctx.projects.forEach((p: any) => lines.push(`- [${p.status}] ${p.name} (${p.client?.name || '-'}) value ${p.currency} ${p.value} deadline ${p.deadline ? p.deadline.toISOString().slice(0, 10) : 'none'}`));
  }
  if (ctx.payments.length) {
    lines.push(`\n## Payments pending/overdue`);
    ctx.payments.forEach((p: any) => lines.push(`- ${p.client?.name}: ${p.currency} ${p.amount} (${p.status}) due ${p.dueDate ? p.dueDate.toISOString().slice(0, 10) : '-'}`));
  }
  if (ctx.tasks.length) {
    lines.push(`\n## Open tasks (top 50)`);
    ctx.tasks.forEach((t) => lines.push(`- [${t.priority}/${t.status}] ${t.title} — due ${t.dueAt ? t.dueAt.toISOString() : 'none'}`));
  }
  if (ctx.logs.length) {
    lines.push(`\n## Recent daily logs`);
    ctx.logs.forEach((l) => lines.push(`- ${l.date.toISOString().slice(0, 10)}: wake ${l.wakeActual || '-'} sleep ${l.sleepActual || '-'} mood ${l.mood || '-'} energy ${l.energy ?? '-'} | ${l.notes || ''}`));
  }
  return lines.join('\n');
}
