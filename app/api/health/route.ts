import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return NextResponse.json({ status: 'healthy', commit: process.env.COMMIT });
  } catch {
    return NextResponse.json({ status: 'database unavailable' }, { status: 503 });
  }
}
