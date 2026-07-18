import { NextResponse } from 'next/server';
import { sendNudge, buildNudge } from '@/lib/coach';
export async function POST() { return NextResponse.json(await sendNudge()); }
export async function GET() { return NextResponse.json(await buildNudge()); }
