import { NextResponse } from 'next/server';
import { sendClientHunt, buildClientHunt } from '@/lib/coach';
export async function POST() { return NextResponse.json(await sendClientHunt()); }
export async function GET() { return NextResponse.json(await buildClientHunt()); }
