import { NextResponse } from 'next/server';
import { sendNight, buildNightReview } from '@/lib/reminders';

export async function POST() { return NextResponse.json(await sendNight()); }
export async function GET() { return NextResponse.json(await buildNightReview()); }
