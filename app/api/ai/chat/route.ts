import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { complete } from '@/lib/anthropic';
import { summarizeContext } from '@/lib/memory';
import { actionSchemas } from '@/lib/actions';

const SYSTEM = `You are BlueOS, a concise life-ops assistant for a single freelance operator in IST.
You have access to local context: memories, goals, projects, payments, tasks, daily logs.
Rules:
- Be concrete and brief. No fluff.
- Prefer Indian Rupees (₹) and Asia/Kolkata times.
- If the user asks you to change data (create/update/delete), do NOT pretend to do it.
  Instead, propose actions in a fenced JSON block named ACTIONS at the END of your reply.
  Format:
  \`\`\`ACTIONS
  [{"name":"create_task","input":{...}}, {"name":"update_payment_status","input":{"id":"...","status":"received"}}]
  \`\`\`
- Allowed action names: ${Object.keys(actionSchemas).join(', ')}.
- Never invent IDs. Use only IDs visible in the context.
- For destructive or status-change actions (delete_memory, update_payment_status, update_project_status, update_task_status), the UI will ask the user to confirm before executing.
- If you have nothing to act on, omit the ACTIONS block.`;

function extractActions(text: string): { actions: any[]; clean: string } {
  const m = text.match(/```ACTIONS\s*([\s\S]*?)```/);
  if (!m) return { actions: [], clean: text };
  try {
    const arr = JSON.parse(m[1].trim());
    if (Array.isArray(arr)) {
      return { actions: arr, clean: text.replace(m[0], '').trim() };
    }
  } catch {}
  return { actions: [], clean: text };
}

export async function POST(req: NextRequest) {
  const { content } = await req.json();
  if (!content) return NextResponse.json({ ok: false, error: 'empty content' }, { status: 400 });
  await prisma.chatMessage.create({ data: { role: 'user', content } });

  const summary = await summarizeContext();
  const recent = await prisma.chatMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 12 });
  const history = recent.reverse().map((m) => ({ role: (m.role === 'system' ? 'assistant' : m.role) as 'user' | 'assistant', content: m.content })).filter((m) => m.role === 'user' || m.role === 'assistant');

  const userMsg = `LOCAL CONTEXT:\n${summary}\n\n---\nUSER: ${content}`;
  const messages = [...history.slice(0, -1), { role: 'user' as const, content: userMsg }];

  const ai = await complete(messages, SYSTEM, 1400);
  const { actions, clean } = ai.ok ? extractActions(ai.text) : { actions: [], clean: ai.text };

  await prisma.chatMessage.create({ data: { role: 'assistant', content: clean, meta: actions.length ? JSON.stringify({ actions }) : null } });

  return NextResponse.json({ ok: ai.ok, text: clean, actions, model: ai.model });
}
