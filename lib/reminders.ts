import { prisma } from './db';
import { complete } from './anthropic';
import { todayISTBounds, fmtIST } from './time';
import { summarizeContext } from './memory';
import { sendTelegram } from './telegram';

export async function buildMorningPlan(): Promise<{ message: string; usedAI: boolean }> {
  const { start, end } = todayISTBounds();
  const [todayTasks, overdue, deadlines, payments, goals, routine] = await Promise.all([
    prisma.task.findMany({ where: { dueAt: { gte: start, lte: end }, status: { in: ['todo', 'in_progress'] } }, orderBy: [{ priority: 'desc' }] }),
    prisma.task.findMany({ where: { dueAt: { lt: start }, status: { in: ['todo', 'in_progress'] } }, orderBy: { dueAt: 'asc' } }),
    prisma.project.findMany({ where: { deadline: { lte: end, gte: start }, status: { in: ['active', 'review', 'waiting_client'] } }, include: { client: true } }),
    prisma.payment.findMany({ where: { status: { in: ['pending', 'partially_received', 'overdue'] } }, include: { client: true }, take: 10 }),
    prisma.goal.findMany({ where: { status: 'active' }, take: 5 }),
    prisma.routineSettings.findUnique({ where: { id: 1 } }),
  ]);

  const fallback: string[] = [];
  fallback.push(`☀️ *Good morning* — ${fmtIST(new Date(), 'EEE, dd MMM yyyy')}`);
  if (routine) fallback.push(`Wake target ${routine.wakeTarget} • Sleep target ${routine.sleepTarget} • Work ${routine.workStart}–${routine.workEnd}`);
  fallback.push('');
  if (overdue.length) {
    fallback.push(`🔴 *Overdue (${overdue.length})*`);
    overdue.slice(0, 5).forEach((t) => fallback.push(`• ${t.title}`));
    fallback.push('');
  }
  if (todayTasks.length) {
    fallback.push(`📌 *Top priorities today*`);
    todayTasks.slice(0, 5).forEach((t) => fallback.push(`• [${t.priority}] ${t.title}`));
    fallback.push('');
  }
  if (deadlines.length) {
    fallback.push(`⏰ *Client deadlines today*`);
    deadlines.forEach((p: any) => fallback.push(`• ${p.name} (${p.client?.name})`));
    fallback.push('');
  }
  if (payments.length) {
    fallback.push(`💰 *Payments to chase*`);
    payments.slice(0, 5).forEach((p: any) => fallback.push(`• ${p.client?.name}: ${p.currency} ${p.amount} (${p.status})`));
    fallback.push('');
  }
  if (goals.length) {
    fallback.push(`🎯 *Goals nudge*`);
    goals.slice(0, 3).forEach((g) => fallback.push(`• ${g.title} — ${g.progress}%`));
    fallback.push('');
  }
  fallback.push('Move with intent. One block at a time.');

  const fallbackMsg = fallback.join('\n');

  // Try AI augmentation
  const summary = await summarizeContext();
  const sys = `You are BlueOS, a concise life-ops assistant. Generate a morning plan in IST.
Rules:
- Output Markdown for Telegram (basic).
- Keep under 1800 chars.
- Order: top 3 priorities, today's deadlines, payment follow-ups, goal nudges, suggested 3-4 schedule blocks, one practical motivational line.
- Never invent facts. Use only the provided context.`;
  const prompt = `Today is ${fmtIST(new Date(), 'EEE, dd MMM yyyy HH:mm')} IST.\n\nCONTEXT:\n${summary}\n\nGenerate the morning plan message.`;
  const ai = await complete([{ role: 'user', content: prompt }], sys, 900);
  if (ai.ok && ai.text) return { message: ai.text, usedAI: true };
  return { message: fallbackMsg, usedAI: false };
}

export async function buildNightReview(): Promise<{ message: string; usedAI: boolean }> {
  const { start, end } = todayISTBounds();
  const [doneToday, missed, payments, routine] = await Promise.all([
    prisma.task.findMany({ where: { completedAt: { gte: start, lte: end } } }),
    prisma.task.findMany({ where: { dueAt: { gte: start, lte: end }, status: { in: ['todo', 'in_progress'] } } }),
    prisma.payment.findMany({ where: { updatedAt: { gte: start, lte: end } }, include: { client: true } }),
    prisma.routineSettings.findUnique({ where: { id: 1 } }),
  ]);

  const lines: string[] = [];
  lines.push(`🌙 *Night review* — ${fmtIST(new Date(), 'EEE, dd MMM yyyy')}`);
  lines.push('');
  lines.push(`✅ Tasks done today: ${doneToday.length}`);
  doneToday.slice(0, 5).forEach((t) => lines.push(`• ${t.title}`));
  lines.push('');
  lines.push(`⏭️ Tasks pending: ${missed.length}`);
  missed.slice(0, 5).forEach((t) => lines.push(`• ${t.title}`));
  lines.push('');
  if (payments.length) {
    lines.push(`💰 Payment changes today:`);
    payments.slice(0, 5).forEach((p: any) => lines.push(`• ${p.client?.name}: ${p.currency} ${p.amount} (${p.status})`));
    lines.push('');
  }
  lines.push('Reply in app:');
  lines.push('• What got done?');
  lines.push('• What did not get done?');
  lines.push('• Any payment received?');
  lines.push('• Any new expense?');
  lines.push('• Any client follow-up?');
  lines.push('• Actual sleep/wake info');
  if (routine) lines.push(`\n💤 Sleep target: ${routine.sleepTarget}. Lights out soon.`);
  return { message: lines.join('\n'), usedAI: false };
}

export async function sendMorning() {
  const { message } = await buildMorningPlan();
  return sendTelegram(message, 'morning');
}
export async function sendNight() {
  const { message } = await buildNightReview();
  return sendTelegram(message, 'night');
}
