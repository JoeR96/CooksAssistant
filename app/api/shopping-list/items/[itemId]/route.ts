import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { shoppingListQueries } from '@/lib/db/queries';

const updateSchema = z.object({
  name: z.string().trim().min(1).max(255),
  quantity: z.string().max(100).nullable(),
  checked: z.boolean(),
  needed: z.boolean(),
}).partial().refine((updates) => Object.keys(updates).length > 0);

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ itemId: string }> }) {
  const userId = await requireAuth();
  const { itemId } = await params;
  const body = updateSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'Nothing valid to update' }, { status: 400 });
  const item = await shoppingListQueries.updateItem(itemId, userId, body.data);
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(item);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ itemId: string }> }) {
  const userId = await requireAuth();
  const { itemId } = await params;
  const ok = await shoppingListQueries.deleteItem(itemId, userId);
  if (!ok) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
