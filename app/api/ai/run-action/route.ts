import { NextRequest, NextResponse } from 'next/server';
import { actionSchemas, runAction, ActionName } from '@/lib/actions';

export async function POST(req: NextRequest) {
  try {
    const { name, input } = await req.json();
    if (!name || !(name in actionSchemas)) return NextResponse.json({ ok: false, error: 'unknown action' }, { status: 400 });
    const result = await runAction(name as ActionName, input);
    return NextResponse.json({ ok: true, result });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 400 });
  }
}
