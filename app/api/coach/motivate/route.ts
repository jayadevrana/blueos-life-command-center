import { NextResponse } from 'next/server';
import { sendMotivation, buildMotivation } from '@/lib/coach';
export async function POST() { return NextResponse.json(await sendMotivation()); }
export async function GET() { return NextResponse.json(await buildMotivation()); }
