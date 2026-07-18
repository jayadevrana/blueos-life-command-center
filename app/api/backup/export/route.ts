import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const data = {
    exportedAt: new Date().toISOString(),
    version: 1,
    settings: await prisma.userSettings.findUnique({ where: { id: 1 } }),
    routine: await prisma.routineSettings.findUnique({ where: { id: 1 } }),
    clients: await prisma.client.findMany(),
    projects: await prisma.project.findMany(),
    deliverables: await prisma.deliverable.findMany(),
    payments: await prisma.payment.findMany(),
    tasks: await prisma.task.findMany(),
    goals: await prisma.goal.findMany(),
    milestones: await prisma.goalMilestone.findMany(),
    transactions: await prisma.transaction.findMany(),
    dailyLogs: await prisma.dailyLog.findMany(),
    memories: await prisma.memory.findMany(),
    chat: await prisma.chatMessage.findMany({ take: 200, orderBy: { createdAt: 'desc' } }),
    reminders: await prisma.reminderLog.findMany({ take: 200, orderBy: { createdAt: 'desc' } }),
  };
  // Strip secrets
  if (data.settings) { (data.settings as any).anthropicApiKey = null; (data.settings as any).telegramBotToken = null; }
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="blueos-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
