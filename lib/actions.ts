// Structured actions the AI (or UI) may invoke. Validated input only.
import { prisma } from './db';
import { z } from 'zod';

// Normalize loose input from the LLM: accept aliases & lenient date strings.
function normalize(name: string, raw: any): any {
  if (!raw || typeof raw !== 'object') return raw;
  const x: any = { ...raw };
  // Aliases
  if (x.client !== undefined && x.clientName === undefined && x.clientId === undefined) {
    if (typeof x.client === 'string') x.clientName = x.client;
    else if (x.client?.id) x.clientId = x.client.id;
    else if (x.client?.name) x.clientName = x.client.name;
    delete x.client;
  }
  if (x.project !== undefined && x.projectName === undefined && x.projectId === undefined) {
    if (typeof x.project === 'string') x.projectName = x.project;
    else if (x.project?.id) x.projectId = x.project.id;
    else if (x.project?.name) x.projectName = x.project.name;
    delete x.project;
  }
  if (x.note !== undefined && x.notes === undefined) { x.notes = x.note; delete x.note; }
  if (x.description !== undefined && x.notes === undefined && (name === 'create_transaction' || name === 'create_payment')) {
    x.notes = x.description; delete x.description;
  }
  // dueDate / due_date → dueAt for tasks
  if (name === 'create_task') {
    if (x.dueDate !== undefined && x.dueAt === undefined) { x.dueAt = x.dueDate; delete x.dueDate; }
    if (x.due_date !== undefined && x.dueAt === undefined) { x.dueAt = x.due_date; delete x.due_date; }
  }
  // update_project_status accepts `projectName` from listener context — map to `name`
  if (name === 'update_project_status' && x.projectName !== undefined && x.name === undefined) {
    x.name = x.projectName; delete x.projectName;
  }
  // update_task_status accepts `taskTitle` → title
  if (name === 'update_task_status' && x.taskTitle !== undefined && x.title === undefined) {
    x.title = x.taskTitle; delete x.taskTitle;
  }
  if (x.title === undefined && x.name !== undefined && (name === 'create_task' || name === 'create_goal' || name === 'create_memory')) {
    if (name !== 'create_memory') x.title = x.name;
  }

  // Lenient date strings — coerce YYYY-MM-DD to ISO
  for (const k of ['dueAt', 'deadline', 'targetDate', 'date', 'reminderAt', 'startDate', 'dueDate', 'receivedAt']) {
    const v = x[k];
    if (typeof v === 'string' && v && !v.includes('T')) {
      const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) x[k] = `${v}T00:00:00.000Z`;
    }
  }
  return x;
}

export const actionSchemas = {
  create_task: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    dueAt: z.string().datetime().optional(),
    reminderAt: z.string().datetime().optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).optional(),
    category: z.string().optional(),
    goalId: z.string().optional(),
    projectId: z.string().optional(),
    projectName: z.string().optional(),
    clientId: z.string().optional(),
    clientName: z.string().optional(),
    notes: z.string().optional(),
  }),
  update_task_status: z.object({
    id: z.string().optional(),
    title: z.string().optional(),
    status: z.enum(['todo', 'in_progress', 'done', 'cancelled']),
  }),
  create_goal: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    category: z.enum(['work', 'finance', 'health', 'learning', 'personal', 'freelance', 'other']).default('personal'),
    type: z.enum(['short_term', 'long_term']).default('short_term'),
    targetDate: z.string().datetime().optional(),
  }),
  update_goal_progress: z.object({ id: z.string(), progress: z.number().min(0).max(100) }),
  create_client: z.object({
    name: z.string().min(1),
    email: z.string().optional(),
    phone: z.string().optional(),
    company: z.string().optional(),
    status: z.enum(['lead', 'active', 'paused', 'completed', 'lost']).default('active'),
    notes: z.string().optional(),
  }),
  create_project: z.object({
    clientId: z.string().optional(),
    clientName: z.string().optional(),
    name: z.string().min(1),
    description: z.string().optional(),
    deadline: z.string().datetime().optional(),
    value: z.number().default(0),
    currency: z.string().default('INR'),
  }),
  update_project_status: z.object({
    id: z.string().optional(),
    name: z.string().optional(),
    clientName: z.string().optional(),
    status: z.enum(['lead', 'active', 'waiting_client', 'review', 'completed', 'cancelled']),
  }),
  create_payment: z.object({
    clientId: z.string().optional(),
    clientName: z.string().optional(),
    projectId: z.string().optional(),
    amount: z.number(),
    currency: z.string().default('INR'),
    dueDate: z.string().datetime().optional(),
    status: z.enum(['pending', 'partially_received', 'received', 'overdue', 'cancelled']).optional(),
    amountReceived: z.number().optional(),
    receivedAt: z.string().datetime().optional(),
    method: z.string().optional(),
    notes: z.string().optional(),
  }),
  update_payment_status: z.object({
    id: z.string().optional(),
    clientName: z.string().optional(),
    projectName: z.string().optional(),
    amount: z.number().optional(),
    status: z.enum(['pending', 'partially_received', 'received', 'overdue', 'cancelled']),
    amountReceived: z.number().optional(),
    receivedAt: z.string().datetime().optional(),
  }),
  create_transaction: z.object({
    type: z.enum(['income', 'expense', 'transfer']),
    amount: z.number(),
    currency: z.string().default('INR'),
    category: z.string().optional(),
    date: z.string().datetime().optional(),
    method: z.string().optional(),
    notes: z.string().optional(),
  }),
  create_daily_log: z.object({
    date: z.string().datetime().optional(),
    wakeActual: z.string().optional(),
    sleepActual: z.string().optional(),
    deepWorkHrs: z.number().optional(),
    mood: z.string().optional(),
    energy: z.number().optional(),
    notes: z.string().optional(),
    wentWell: z.string().optional(),
    slipped: z.string().optional(),
  }),
  create_memory: z.object({
    kind: z.string(),
    key: z.string().optional(),
    value: z.string().min(1),
    weight: z.number().min(1).max(10).default(5),
    pinned: z.boolean().default(false),
  }),
  update_memory: z.object({
    id: z.string(),
    value: z.string().optional(),
    weight: z.number().min(1).max(10).optional(),
    pinned: z.boolean().optional(),
  }),
  delete_memory: z.object({ id: z.string() }),
};

export type ActionName = keyof typeof actionSchemas;

export async function runAction(name: ActionName, raw: unknown) {
  const schema = actionSchemas[name];
  if (!schema) throw new Error(`Unknown action: ${name}`);
  // Normalize aliases + lenient dates from LLM output before validation.
  const normalized = normalize(name, raw);
  // Resolve projectName → projectId if possible (best-effort, not in zod schema for create_payment).
  if ((name === 'create_payment' || name === 'create_task') && normalized?.projectName && !normalized?.projectId) {
    const proj = await prisma.project.findFirst({ where: { name: { equals: normalized.projectName } } });
    if (proj) normalized.projectId = proj.id;
    delete normalized.projectName;
  }
  const input: any = schema.parse(normalized);

  switch (name) {
    case 'create_task': {
      const data: any = { ...input };
      delete data.clientName; delete data.projectName;
      if (!data.clientId && input.clientName) {
        const c = await prisma.client.findFirst({ where: { name: { equals: input.clientName } } });
        if (c) data.clientId = c.id;
      }
      data.dueAt = input.dueAt ? new Date(input.dueAt) : null;
      data.reminderAt = input.reminderAt ? new Date(input.reminderAt) : null;
      return prisma.task.create({ data });
    }
    case 'update_task_status': {
      let id: string | undefined = input.id;
      if (!id && input.title) {
        const t = await prisma.task.findFirst({ where: { title: { contains: input.title } }, orderBy: { createdAt: 'desc' } });
        if (t) id = t.id;
      }
      if (!id) throw new Error('update_task_status: provide id or title');
      return prisma.task.update({ where: { id }, data: { status: input.status, completedAt: input.status === 'done' ? new Date() : null } });
    }
    case 'create_goal': {
      return prisma.goal.create({ data: { ...input, targetDate: input.targetDate ? new Date(input.targetDate) : null } });
    }
    case 'update_goal_progress': {
      return prisma.goal.update({
        where: { id: input.id },
        data: { progress: input.progress, status: input.progress >= 100 ? 'completed' : undefined },
      });
    }
    case 'create_client':
      return prisma.client.create({ data: input });
    case 'create_project': {
      let clientId: string | undefined = input.clientId;
      if (!clientId && input.clientName) {
        const c = await prisma.client.findFirst({ where: { name: { equals: input.clientName } } }) ||
          await prisma.client.create({ data: { name: input.clientName, status: 'active' } });
        clientId = c.id;
      }
      if (!clientId) throw new Error('clientId or clientName required for create_project');
      const { clientName: _cn, ...rest } = input;
      return prisma.project.create({ data: { ...rest, clientId, deadline: input.deadline ? new Date(input.deadline) : null } });
    }
    case 'update_project_status': {
      let id: string | undefined = input.id;
      if (!id) {
        const where: any = {};
        if (input.name) where.name = { contains: input.name };
        if (input.clientName) {
          const c = await prisma.client.findFirst({ where: { name: { equals: input.clientName } } });
          if (c) where.clientId = c.id;
        }
        if (Object.keys(where).length === 0) throw new Error('update_project_status: provide id or name/clientName');
        const proj = await prisma.project.findFirst({ where, orderBy: { createdAt: 'desc' } });
        if (!proj) throw new Error('update_project_status: no matching project');
        id = proj.id;
      }
      return prisma.project.update({ where: { id }, data: { status: input.status } });
    }
    case 'create_payment': {
      let clientId: string | undefined = input.clientId;
      if (!clientId && input.clientName) {
        const c = await prisma.client.findFirst({ where: { name: { equals: input.clientName } } }) ||
          await prisma.client.create({ data: { name: input.clientName, status: 'active' } });
        clientId = c.id;
      }
      if (!clientId && input.projectId) {
        const proj = await prisma.project.findUnique({ where: { id: input.projectId } });
        if (proj) clientId = proj.clientId;
      }
      if (!clientId) throw new Error('clientId / clientName / projectId required for create_payment');
      const { clientName: _cn, ...rest } = input;
      const data: any = { ...rest, clientId, dueDate: input.dueDate ? new Date(input.dueDate) : null };
      if (input.receivedAt) data.receivedAt = new Date(input.receivedAt);
      if (input.status === 'received' && data.amountReceived === undefined) data.amountReceived = input.amount;
      if (input.status === 'received' && !data.receivedAt) data.receivedAt = new Date();
      const p = await prisma.payment.create({ data });
      // Auto-create income transaction if received
      if (p.status === 'received') {
        await prisma.transaction.create({ data: {
          type: 'income', amount: p.amount, currency: p.currency, category: 'freelance',
          clientId: p.clientId, projectId: p.projectId || null, notes: 'Advance / payment received via Telegram',
        } }).catch(() => {});
      }
      return p;
    }
    case 'update_payment_status': {
      let id: string | undefined = input.id;
      if (!id) {
        // Search by client/project/amount
        const where: any = {};
        if (input.clientName) {
          const c = await prisma.client.findFirst({ where: { name: { equals: input.clientName } } });
          if (c) where.clientId = c.id;
        }
        if (input.projectName) {
          const p = await prisma.project.findFirst({ where: { name: { equals: input.projectName } } });
          if (p) where.projectId = p.id;
        }
        if (input.amount !== undefined) where.amount = input.amount;
        if (Object.keys(where).length === 0) throw new Error('update_payment_status: provide id or clientName/projectName/amount to find the payment');
        const candidates = await prisma.payment.findMany({ where, orderBy: { createdAt: 'desc' } });
        if (!candidates.length) throw new Error('update_payment_status: no matching payment');
        if (candidates.length > 1 && input.amount === undefined) throw new Error('update_payment_status: ambiguous match — specify amount');
        id = candidates[0].id;
      }
      const data: any = {
        status: input.status,
        amountReceived: input.amountReceived,
        receivedAt: input.receivedAt ? new Date(input.receivedAt) : input.status === 'received' ? new Date() : undefined,
      };
      // If receiving fully, set amountReceived = amount
      if (input.status === 'received' && data.amountReceived === undefined) {
        const p = await prisma.payment.findUnique({ where: { id } });
        if (p) data.amountReceived = p.amount;
      }
      const updated = await prisma.payment.update({ where: { id }, data });
      // Auto income txn on full receipt
      if (input.status === 'received') {
        const fresh = await prisma.payment.findUnique({ where: { id }, include: { client: true } });
        if (fresh) {
          await prisma.transaction.create({ data: {
            type: 'income', amount: fresh.amount, currency: fresh.currency, category: 'freelance',
            clientId: fresh.clientId, projectId: fresh.projectId || null,
            notes: `Payment received: ${fresh.client?.name}`,
          } }).catch(() => {});
        }
      }
      return updated;
    }
    case 'create_transaction':
      return prisma.transaction.create({ data: { ...input, date: input.date ? new Date(input.date) : new Date() } });
    case 'create_daily_log': {
      const date = input.date ? new Date(input.date) : new Date(new Date().toDateString());
      return prisma.dailyLog.upsert({ where: { date }, create: { ...input, date }, update: { ...input, date } });
    }
    case 'create_memory':
      return prisma.memory.create({ data: input });
    case 'update_memory':
      return prisma.memory.update({ where: { id: input.id }, data: input });
    case 'delete_memory':
      return prisma.memory.delete({ where: { id: input.id } });
  }
}

export const destructiveActions: ActionName[] = ['delete_memory', 'update_payment_status', 'update_project_status', 'update_task_status'];
