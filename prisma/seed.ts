import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.userSettings.upsert({
    where: { id: 1 },
    create: { id: 1, displayName: 'Operator' },
    update: {},
  });
  await prisma.routineSettings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      morningRoutine: JSON.stringify(['Hydrate 500ml', '10 min mobility', 'Cold shower', 'Plan day (5 min)']),
      nightRoutine: JSON.stringify(['Phone away 22:30', 'Journal 5 min', 'Read 15 min', 'Lights out 23:00']),
    },
    update: {},
  });

  const acme = await prisma.client.upsert({
    where: { id: 'seed-client-acme' },
    create: { id: 'seed-client-acme', name: 'Acme Studios', email: 'hello@acme.example', company: 'Acme', status: 'active' },
    update: {},
  });
  const blue = await prisma.client.upsert({
    where: { id: 'seed-client-bluefin' },
    create: { id: 'seed-client-bluefin', name: 'Bluefin Labs', email: 'pm@bluefin.example', status: 'active' },
    update: {},
  });

  const proj1 = await prisma.project.upsert({
    where: { id: 'seed-proj-website' },
    create: {
      id: 'seed-proj-website',
      clientId: acme.id,
      name: 'Acme Website Revamp',
      description: 'Marketing site rebuild on Next.js',
      status: 'active',
      value: 120000,
      currency: 'INR',
      deadline: new Date(Date.now() + 14 * 86400000),
    },
    update: {},
  });
  await prisma.project.upsert({
    where: { id: 'seed-proj-app' },
    create: {
      id: 'seed-proj-app',
      clientId: blue.id,
      name: 'Bluefin Mobile App',
      status: 'waiting_client',
      value: 250000,
      currency: 'INR',
      deadline: new Date(Date.now() + 45 * 86400000),
    },
    update: {},
  });

  await prisma.payment.upsert({
    where: { id: 'seed-pay-1' },
    create: {
      id: 'seed-pay-1',
      clientId: acme.id,
      projectId: proj1.id,
      amount: 60000,
      currency: 'INR',
      status: 'pending',
      dueDate: new Date(Date.now() + 7 * 86400000),
      notes: 'Milestone 1 invoice',
    },
    update: {},
  });

  await prisma.goal.upsert({
    where: { id: 'seed-goal-1' },
    create: {
      id: 'seed-goal-1',
      title: 'Reach ₹3L MRR from freelance',
      category: 'finance',
      type: 'long_term',
      progress: 35,
      targetDate: new Date(Date.now() + 180 * 86400000),
    },
    update: {},
  });
  await prisma.goal.upsert({
    where: { id: 'seed-goal-2' },
    create: { id: 'seed-goal-2', title: 'Ship Acme website v1', category: 'freelance', type: 'short_term', progress: 60, targetDate: new Date(Date.now() + 14 * 86400000) },
    update: {},
  });

  await prisma.task.upsert({
    where: { id: 'seed-task-1' },
    create: { id: 'seed-task-1', title: 'Send Acme milestone 1 invoice', priority: 'high', clientId: acme.id, projectId: proj1.id, dueAt: new Date(Date.now() + 4 * 3600000) },
    update: {},
  });
  await prisma.task.upsert({
    where: { id: 'seed-task-2' },
    create: { id: 'seed-task-2', title: 'Draft Bluefin scope doc', priority: 'medium', clientId: blue.id, dueAt: new Date(Date.now() + 86400000) },
    update: {},
  });
  await prisma.task.upsert({
    where: { id: 'seed-task-3' },
    create: { id: 'seed-task-3', title: 'Daily 30-min walk', priority: 'low', recurring: 'daily', dueAt: new Date(Date.now() + 6 * 3600000) },
    update: {},
  });

  await prisma.transaction.create({ data: { type: 'income', amount: 60000, currency: 'INR', category: 'freelance', notes: 'Acme M0 advance', clientId: acme.id, projectId: proj1.id } }).catch(() => {});
  await prisma.transaction.create({ data: { type: 'expense', amount: 1499, currency: 'INR', category: 'subscriptions', notes: 'Hosting' } }).catch(() => {});

  await prisma.memory.create({ data: { kind: 'profile', key: 'role', value: 'Independent full-stack freelancer based in India.', weight: 8, pinned: true } }).catch(() => {});
  await prisma.memory.create({ data: { kind: 'preference', key: 'workstyle', value: 'Prefers deep work blocks 10:00–12:30 IST. Avoid meetings before 11:00.', weight: 7, pinned: true } }).catch(() => {});

  console.log('Seed complete.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
