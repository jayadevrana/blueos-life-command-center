import { NextResponse } from 'next/server';
import { getResolvedSecrets } from '@/lib/settings';

export async function GET() {
  const { tgToken } = await getResolvedSecrets();
  if (!tgToken) return NextResponse.json({ ok: false, error: 'No bot token. Save token in Settings first.' });
  try {
    const r = await fetch(`https://api.telegram.org/bot${tgToken}/getUpdates`);
    const d = await r.json();
    if (!d.ok) return NextResponse.json({ ok: false, error: d.description || 'Telegram error' });
    const chats = new Map<string, any>();
    for (const u of d.result || []) {
      const c = u.message?.chat || u.edited_message?.chat || u.channel_post?.chat;
      if (c?.id) chats.set(String(c.id), { id: c.id, type: c.type, title: c.title || c.username || `${c.first_name || ''} ${c.last_name || ''}`.trim() });
    }
    return NextResponse.json({ ok: true, chats: Array.from(chats.values()), raw: d.result?.length || 0 });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) });
  }
}
