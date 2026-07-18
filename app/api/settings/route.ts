import { NextRequest, NextResponse } from 'next/server';
import { getSettings, updateSettings } from '@/lib/settings';
import { reloadScheduler } from '@/lib/scheduler';

export async function GET() {
  return NextResponse.json({ settings: await getSettings() });
}

export async function PATCH(req: NextRequest) {
  const b = await req.json();
  const s = await updateSettings(b);
  reloadScheduler().catch(() => {});
  return NextResponse.json({ ok: true, settings: s });
}
