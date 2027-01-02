import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { isForeignKeyError } from '@/lib/db/errors';
import { ingredientQueries } from '@/lib/db/queries';
import { labelSchema } from '@/lib/nutrition';
import { AISLE_ORDER } from '@/lib/shopping/aisles';

type Context = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  name: z.string().trim().min(1).max(255),
  aisle: z.enum(AISLE_ORDER),
  pantry: z.boolean(),
  freezer: z.boolean(),
  label: labelSchema.nullable(),
}).partial().refine((updates) => Object.keys(updates).length > 0);

/** Returns the entry as it is now. A name another entry has merges the two, so the id can differ from the one asked for. */
export async function PATCH(request: NextRequest, { params }: Context) {
  const userId = await requireAuth();
  const { id } = await params;
  const body = updateSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'Nothing valid to update' }, { status: 400 });
  const entry = await ingredientQueries.update(id, userId, body.data);
  if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(entry);
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  const userId = await requireAuth();
  const { id } = await params;
  try {
    const deleted = await ingredientQueries.delete(id, userId);
    return deleted ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    if (isForeignKeyError(error)) return NextResponse.json({ error: 'A recipe uses this ingredient.' }, { status: 409 });
    throw error;
  }
}
