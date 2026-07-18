import { getResolvedSecrets } from './settings';
import { prisma } from './db';

export async function sendTelegram(message: string, kind: 'morning' | 'night' | 'manual' | 'test' = 'manual') {
  const { tgToken, tgChatId } = await getResolvedSecrets();
  if (!tgToken || !tgChatId) {
    await prisma.reminderLog.create({
      data: { kind, channel: 'telegram', status: 'failed', message, error: 'Missing Telegram token or chat ID' },
    });
    return { ok: false, error: 'Missing Telegram token or chat ID. Add them in Settings.' };
  }
  try {
    const url = `https://api.telegram.org/bot${tgToken}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: tgChatId, text: message, parse_mode: 'Markdown', disable_web_page_preview: true }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description || 'Telegram error');
    await prisma.reminderLog.create({ data: { kind, channel: 'telegram', status: 'sent', message } });
    return { ok: true };
  } catch (e: any) {
    await prisma.reminderLog.create({
      data: { kind, channel: 'telegram', status: 'failed', message, error: String(e?.message || e) },
    });
    return { ok: false, error: String(e?.message || e) };
  }
}
