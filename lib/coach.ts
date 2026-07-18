import { prisma } from './db';
import { complete } from './anthropic';
import { summarizeContext } from './memory';
import { sendTelegram } from './telegram';
import { todayISTBounds, fmtIST } from './time';
import { getSettings } from './settings';

const FALLBACK_HUNT_PLACES = [
  '*LinkedIn search* — `("MT5" OR "trading bot") AND ("hiring" OR "freelance") AND India` + filter Posts → 24h.',
  '*Upwork* — saved searches: "Next.js audit", "AI integration", "MT5 EA". Apply within 30 min of post.',
  '*Reddit* — r/forFire, r/algotrading, r/SaaS, r/Entrepreneur — comment with value first, DM second.',
  '*X / Twitter advanced search* — `min_faves:10 ("looking for dev" OR "need a dev") (next.js OR claude OR mt5)`.',
  '*IndieHackers* — "Looking for help" + "milestones" threads from last week.',
  '*Discord* — Build in Public, IndieWorldwide, MT5 traders, Anthropic Builders — search #jobs / #showcase.',
  '*WhatsApp / Telegram groups* — Indian freelance / dev groups; pin a 2-line "what I do, what I charge".',
  '*Cold list (warm)* — message 5 past clients asking "anything brewing for Q2?".',
  '*Local* — message 3 agencies in your city offering overflow capacity.',
];

const FALLBACK_OUTREACH = [
  '*LinkedIn DM* — "Saw your post about [thing]. I built [adjacent thing]; happy to share a 5-min Loom of how I\'d approach it. No ask."',
  '*Upwork cover* — Mirror first sentence of brief in your own words → 2 lines on a similar shipped project → 1 link → 1 question.',
  '*Past-client* — "Hey [name], BlueOS-bot reminded me to check in. Anything on your roadmap I could lift this month?"',
];

export async function buildClientHunt(): Promise<{ message: string; usedAI: boolean }> {
  const s = await getSettings();
  const today = fmtIST(new Date(), 'EEE, dd MMM yyyy');
  const positioning = s.operatorPositioning;

  const sys = `You are BlueOS, a freelance growth coach. The operator is in India (IST).
Generate a *daily client-hunting briefing* in Markdown for Telegram.
Constraints:
- Under 1500 chars. No fluff. Action-oriented.
- Format:
  *🎯 Client hunt — <date>*
  *Where to look today (5–7 spots)* — bullet list with a specific search/query/URL pattern, not generic advice.
  *Outreach templates (2–3 short)* — different angles (cold, warm, agency).
  *Today's micro-target* — 1 concrete action ≤ 25 min that the user must complete today.
- Tailor to the operator's positioning and to the current pipeline (avoid suggesting outreach to clients already in pipeline).
- Use ₹ for any pricing.`;

  const ctx = await summarizeContext();
  const prompt = `Today: ${today}\n\nOperator positioning:\n${positioning}\n\nLOCAL PIPELINE:\n${ctx}\n\nGenerate the briefing.`;
  const ai = await complete([{ role: 'user', content: prompt }], sys, 800);
  if (ai.ok && ai.text) return { message: ai.text, usedAI: true };

  // Fallback
  const lines: string[] = [];
  lines.push(`🎯 *Client hunt — ${today}*`);
  lines.push('');
  lines.push('*Where to look today*');
  FALLBACK_HUNT_PLACES.slice(0, 7).forEach((p) => lines.push(`• ${p}`));
  lines.push('');
  lines.push('*Outreach templates*');
  FALLBACK_OUTREACH.forEach((p) => lines.push(`• ${p}`));
  lines.push('');
  lines.push('*Today\'s micro-target* — Send 5 cold messages within next 25 minutes. Don\'t edit. Just send.');
  return { message: lines.join('\n'), usedAI: false };
}

export async function buildNudge(): Promise<{ message: string; usedAI: boolean }> {
  const { start, end } = todayISTBounds();
  const [pending, overdue, payments, recent] = await Promise.all([
    prisma.task.findMany({ where: { dueAt: { gte: start, lte: end }, status: { in: ['todo', 'in_progress'] } }, orderBy: [{ priority: 'desc' }] }),
    prisma.task.findMany({ where: { dueAt: { lt: start }, status: { in: ['todo', 'in_progress'] } }, orderBy: { dueAt: 'asc' }, take: 3 }),
    prisma.payment.findMany({ where: { status: { in: ['pending', 'partially_received', 'overdue'] } }, include: { client: true }, orderBy: { dueDate: 'asc' }, take: 5 }),
    prisma.dailyLog.findFirst({ orderBy: { date: 'desc' } }),
  ]);
  const candidate = overdue[0] || pending[0];

  const sys = `You are BlueOS, a sharp accountability coach. Generate a SHORT punchy Telegram nudge.
Rules:
- Under 280 chars total. Markdown.
- 1 line: pick ONE thing to do RIGHT NOW. Be specific (use the actual task title if given).
- 1 line: a brief 'why it matters' or sharp motivational line. Not generic. No emoji spam.
- Add a payment chase line ONLY if there's an overdue payment.
- No greetings, no signoffs.`;

  const ctx = `Now: ${fmtIST(new Date(), 'EEE HH:mm')} IST.
Pending today: ${pending.length}. Overdue: ${overdue.length}. Pending payments: ${payments.length}.
${candidate ? `Top candidate task: "${candidate.title}" [${candidate.priority}] ${candidate.dueAt ? '(due ' + fmtIST(candidate.dueAt, 'HH:mm') + ')' : ''}.` : 'No tasks scheduled.'}
${payments[0] ? `Top pending payment: ${payments[0].client?.name} ₹${payments[0].amount}.` : ''}
${recent ? `Last log mood: ${recent.mood || '-'}, energy ${recent.energy ?? '-'}.` : ''}`;

  const ai = await complete([{ role: 'user', content: ctx }], sys, 200);
  if (ai.ok && ai.text) return { message: ai.text.trim(), usedAI: true };

  if (!candidate) return { message: '⏰ Open block. Pick the highest-leverage thing in your goals list and ship 25 min on it. Now.', usedAI: false };
  return { message: `⏰ *Now → ${candidate.title}*\nOne 25-min block. Phone face down. Tab count = 1.`, usedAI: false };
}

export async function buildMotivation(): Promise<{ message: string; usedAI: boolean }> {
  const ctx = await summarizeContext();
  const sys = `You are BlueOS, a calm and direct mid-day check-in coach. Output a short Telegram message (<350 chars):
- 1 line: what's likely the highest ROI use of the next 90 minutes given the pipeline.
- 1 line: a sharp practical reminder (no clichés). Reference a real thing in pipeline if possible.
- No greetings.`;
  const ai = await complete([{ role: 'user', content: `Now: ${fmtIST(new Date(), 'EEE HH:mm')} IST\nPIPELINE:\n${ctx}` }], sys, 250);
  if (ai.ok && ai.text) return { message: ai.text.trim(), usedAI: true };
  return { message: '🔥 Mid-day check: chase the one payment that\'s closest to "received". Money in beats new leads today.', usedAI: false };
}

export async function sendClientHunt() {
  const { message } = await buildClientHunt();
  return sendTelegram(message, 'manual');
}
export async function sendNudge() {
  const { message } = await buildNudge();
  return sendTelegram(message, 'manual');
}
export async function sendMotivation() {
  const { message } = await buildMotivation();
  return sendTelegram(message, 'manual');
}
