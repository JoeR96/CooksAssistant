import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { ingredientQueries } from '@/lib/db/queries';

const bodySchema = z.object({ name: z.string().trim().min(1).max(255) });

/** Adds an entry to the catalogue, or returns the one that already means the same. */
export async function POST(request: NextRequest) {
  const userId = await requireAuth();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'name is required' }, { status: 400 });
  return NextResponse.json(await ingredientQueries.findOrCreate(userId, body.data.name), { status: 201 });
}
