import { NextResponse } from 'next/server';
import { sendMorning, buildMorningPlan } from '@/lib/reminders';

export async function POST() { return NextResponse.json(await sendMorning()); }
export async function GET() { return NextResponse.json(await buildMorningPlan()); }
