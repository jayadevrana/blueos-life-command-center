import { NextResponse } from 'next/server';
export async function GET() {
  return NextResponse.json({
    hasAnthropic: !!process.env.ANTHROPIC_API_KEY,
    keyLen: (process.env.ANTHROPIC_API_KEY || '').length,
    model: process.env.ANTHROPIC_MODEL || null,
    tz: process.env.TZ || null,
  });
}
