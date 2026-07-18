import { prisma } from './db';
import { getResolvedSecrets } from './settings';
import { complete } from './anthropic';
import { summarizeContext } from './memory';
import { actionSchemas, runAction, ActionName, destructiveActions } from './actions';
import { sendMorning, sendNight } from './reminders';
import { sendClientHunt, sendNudge, sendMotivation } from './coach';

const SYSTEM_PROMPT = `You are BlueOS, a personal life-ops assistant invoked from a private Telegram chat. You manage tasks, goals, freelance clients, projects, payments, transactions, daily logs and memories — all stored in a local SQLite database.

You have a structured action system. To change data, append at the END of your reply a fenced JSON block:

\`\`\`ACTIONS
[{"name":"create_client","input":{...}},{"name":"create_project","input":{...}}]
\`\`\`

Allowed action names: ${Object.keys(actionSchemas).join(', ')}

Hard rules:
- Be terse. The user is on mobile. Use short bullets.
- Currency = ₹ (INR). Timezone = Asia/Kolkata. Today's date is provided in context.
- When the user describes a new freelance engagement (client + project + advance + balance + deadline), generate ALL needed actions in ONE batch:
  1. create_client (if client name not already in context)
  2. create_project (referencing client by id from context, OR using the new client's name — backend will handle)
  3. create_payment for advance with status "received" if already paid, amountReceived = amount paid
  4. create_payment for balance with status "pending"
  5. Optionally create_task for project kickoff
- Use ISO datetime strings for any date fields (e.g. "2026-05-06T18:30:00.000Z").
- Never invent client/project IDs. If the client doesn't exist in context, create one — for downstream actions, use the placeholder string "@last_client" as clientId; the runner will resolve it. Same with "@last_project" for projectId.
- Confirm in one short paragraph what you did. Don't repeat the JSON in prose.
- If the user asks something purely informational (no data change), do NOT include the ACTIONS block.
- For destructive operations (update_payment_status, update_project_status, update_task_status, delete_memory) — still propose them; the system will execute and report.

Stay focused. No filler.`;

const REPLY_HEADER = '🤖 *BlueOS*\n';

let started = false;
let offset = 0;
let stop = false;

async function tgFetch(token: string, method: string, params: Record<string, any> = {}) {
  const url = `https://api.telegram.org/bot${token}/${method}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

async function reply(token: string, chatId: string | number, text: string) {
  await tgFetch(token, 'sendMessage', { chat_id: chatId, text, parse_mode: 'Markdown', disable_web_page_preview: true }).catch(() => {});
}

function extractActions(text: string): { actions: any[]; clean: string } {
  const m = text.match(/```ACTIONS\s*([\s\S]*?)```/);
  if (!m) return { actions: [], clean: text };
  try {
    const arr = JSON.parse(m[1].trim());
    if (Array.isArray(arr)) return { actions: arr, clean: text.replace(m[0], '').trim() };
  } catch {}
  return { actions: [], clean: text };
}

async function runActionsBatch(actions: any[]): Promise<{ name: string; ok: boolean; result?: any; error?: string }[]> {
  const out: { name: string; ok: boolean; result?: any; error?: string }[] = [];
  let lastClientId: string | null = null;
  let lastProjectId: string | null = null;
  for (const a of actions) {
    try {
      if (!a?.name || !(a.name in actionSchemas)) {
        out.push({ name: a?.name || '?', ok: false, error: 'unknown action' });
        continue;
      }
      const input = { ...(a.input || {}) };
      // Resolve placeholders
      if (input.clientId === '@last_client' && lastClientId) input.clientId = lastClientId;
      if (input.projectId === '@last_project' && lastProjectId) input.projectId = lastProjectId;
      const r: any = await runAction(a.name as ActionName, input);
      if (a.name === 'create_client') lastClientId = r.id;
      if (a.name === 'create_project') lastProjectId = r.id;
      out.push({ name: a.name, ok: true, result: r });
    } catch (e: any) {
      out.push({ name: a?.name || '?', ok: false, error: String(e?.message || e) });
    }
  }
  return out;
}

function summarizeResults(results: { name: string; ok: boolean; result?: any; error?: string }[]): string {
  if (!results.length) return '';
  const lines: string[] = ['', '*Executed:*'];
  for (const r of results) {
    if (!r.ok) { lines.push(`❌ ${r.name}: ${r.error}`); continue; }
    const x = r.result;
    switch (r.name) {
      case 'create_client': lines.push(`✅ Client: ${x.name}`); break;
      case 'create_project': lines.push(`✅ Project: ${x.name} • ${x.currency} ${x.value} • deadline ${x.deadline ? x.deadline.toISOString().slice(0, 10) : '—'}`); break;
      case 'create_payment': lines.push(`✅ Payment: ${x.currency} ${x.amount} (${x.status})`); break;
      case 'create_task': lines.push(`✅ Task: ${x.title}`); break;
      case 'create_goal': lines.push(`✅ Goal: ${x.title}`); break;
      case 'create_transaction': lines.push(`✅ ${x.type}: ${x.currency} ${x.amount}`); break;
      case 'create_memory': lines.push(`✅ Remembered: ${x.value.slice(0, 60)}`); break;
      case 'create_daily_log': lines.push(`✅ Daily log saved`); break;
      case 'update_task_status': lines.push(`✅ Task → ${x.status}`); break;
      case 'update_goal_progress': lines.push(`✅ Goal → ${x.progress}%`); break;
      case 'update_payment_status': lines.push(`✅ Payment → ${x.status}`); break;
      case 'update_project_status': lines.push(`✅ Project → ${x.status}`); break;
      case 'update_memory': lines.push(`✅ Memory updated`); break;
      case 'delete_memory': lines.push(`🗑️ Memory deleted`); break;
      default: lines.push(`✅ ${r.name}`);
    }
  }
  return lines.join('\n');
}

async function handleCommand(token: string, chatId: string, text: string): Promise<boolean> {
  const cmd = text.trim().toLowerCase();
  if (cmd === '/start' || cmd === '/help') {
    await reply(token, chatId, `${REPLY_HEADER}\nBlueOS connected. Just type naturally:\n\n• "Create a project for client XYZ — MT5 automation, ₹10k advance received, ₹20k balance, deadline 10 days"\n• "Mark Acme milestone 1 as received"\n• "Add task: send invoice to Bluefin tomorrow 11am"\n• "What payments are pending?"\n• "Plan my day"\n\n*Commands*\n/morning — morning plan\n/night — night review\n/today — today's tasks\n/clients — list clients\n/payments — pending invoices\n/hunt — daily client-hunt briefing\n/nudge — what to do right now\n/motivate — mid-day push\n/help — this message`);
    return true;
  }
  if (cmd === '/morning') { await sendMorning(); return true; }
  if (cmd === '/night') { await sendNight(); return true; }
  if (cmd === '/hunt') { await sendClientHunt(); return true; }
  if (cmd === '/nudge') { await sendNudge(); return true; }
  if (cmd === '/motivate' || cmd === '/motivation') { await sendMotivation(); return true; }
  if (cmd === '/today') {
    const now = new Date();
    const start = new Date(now); start.setHours(0,0,0,0);
    const end = new Date(now); end.setHours(23,59,59,999);
    const tasks = await prisma.task.findMany({ where: { dueAt: { gte: start, lte: end }, status: { in: ['todo', 'in_progress'] } }, orderBy: [{ priority: 'desc' }] });
    const lines = [`${REPLY_HEADER}*Today (${tasks.length})*`];
    if (tasks.length === 0) lines.push('— Nothing scheduled.');
    tasks.forEach((t) => lines.push(`• [${t.priority}] ${t.title}`));
    await reply(token, chatId, lines.join('\n'));
    return true;
  }
  if (cmd === '/clients') {
    const cs = await prisma.client.findMany({ orderBy: { updatedAt: 'desc' }, take: 20 });
    const lines = [`${REPLY_HEADER}*Clients (${cs.length})*`];
    cs.forEach((c) => lines.push(`• ${c.name} (${c.status})`));
    await reply(token, chatId, lines.join('\n'));
    return true;
  }
  if (cmd === '/payments') {
    const ps = await prisma.payment.findMany({ where: { status: { in: ['pending', 'partially_received', 'overdue'] } }, include: { client: true } });
    const lines = [`${REPLY_HEADER}*Pending payments (${ps.length})*`];
    ps.forEach((p: any) => lines.push(`• ${p.client?.name}: ${p.currency} ${p.amount - p.amountReceived} (${p.status})`));
    if (!ps.length) lines.push('— All clear.');
    await reply(token, chatId, lines.join('\n'));
    return true;
  }
  return false;
}

async function processMessage(token: string, chatId: string | number, content: string) {
  // Persist user message
  await prisma.chatMessage.create({ data: { role: 'user', content: `[telegram] ${content}` } }).catch(() => {});

  const summary = await summarizeContext();
  const today = new Date();
  const userMsg = `LOCAL CONTEXT:\n${summary}\n\nNOW: ${today.toISOString()} (Asia/Kolkata)\n\n---\nUSER: ${content}`;

  const ai = await complete([{ role: 'user', content: userMsg }], SYSTEM_PROMPT, 1400);
  if (!ai.ok) {
    await reply(token, String(chatId), `${REPLY_HEADER}❌ AI error: ${ai.text}`);
    return;
  }
  const { actions, clean } = extractActions(ai.text);

  let resultsText = '';
  if (actions.length) {
    const results = await runActionsBatch(actions);
    resultsText = summarizeResults(results);
  }

  await prisma.chatMessage.create({ data: { role: 'assistant', content: clean, meta: actions.length ? JSON.stringify({ actions }) : null } }).catch(() => {});

  const msg = `${REPLY_HEADER}${clean}${resultsText}`.slice(0, 3800);
  await reply(token, String(chatId), msg);
}

async function tick() {
  try {
    const { tgToken, tgChatId } = await getResolvedSecrets();
    if (!tgToken) return;
    const r: any = await tgFetch(tgToken, 'getUpdates', { offset, timeout: 25, allowed_updates: ['message'] });
    if (!r?.ok) return;
    for (const u of r.result || []) {
      offset = Math.max(offset, u.update_id + 1);
      const m = u.message;
      if (!m?.text) continue;
      const fromChat = String(m.chat?.id || '');
      if (tgChatId && fromChat !== String(tgChatId)) continue; // restrict to configured chat
      const text: string = m.text;
      try {
        if (text.startsWith('/')) {
          const handled = await handleCommand(tgToken, fromChat, text);
          if (handled) continue;
        }
        await processMessage(tgToken, fromChat, text);
      } catch (e: any) {
        await reply(tgToken, fromChat, `${REPLY_HEADER}❌ Error: ${String(e?.message || e).slice(0, 300)}`);
      }
    }
  } catch (e) {
    // swallow; loop continues
  }
}

// Exposed for testing — runs the same pipeline against an arbitrary text without going through Telegram polling.
export async function simulateIncoming(text: string) {
  const { tgToken, tgChatId } = await getResolvedSecrets();
  if (!tgToken || !tgChatId) return { ok: false, error: 'Telegram not configured' };
  if (text.startsWith('/')) {
    const handled = await handleCommand(tgToken, tgChatId, text);
    if (handled) return { ok: true, mode: 'command' };
  }
  await processMessage(tgToken, tgChatId, text);
  return { ok: true, mode: 'message' };
}

export async function startTelegramListener() {
  if (started) return;
  started = true;
  console.log('[telegram] listener starting');
  // Drop any pre-existing offset by reading once with no offset
  try {
    const { tgToken } = await getResolvedSecrets();
    if (tgToken) {
      const r: any = await tgFetch(tgToken, 'getUpdates', { timeout: 0 });
      if (r?.ok) for (const u of r.result || []) offset = Math.max(offset, u.update_id + 1);
    }
  } catch {}
  // Loop
  (async function loop() {
    while (!stop) {
      await tick();
      // tiny gap between polls
      await new Promise((r) => setTimeout(r, 500));
    }
  })().catch((e) => console.error('[telegram] loop crashed', e));
}

export function stopTelegramListener() { stop = true; }
