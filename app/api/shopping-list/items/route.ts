import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { addToShoppingList } from '@/lib/services/shopping-list-generator';

const bodySchema = z.union([
  z.object({ ingredientId: z.uuid() }),
  z.object({ name: z.string().trim().min(1).max(255) }),
]);

export async function POST(request: NextRequest) {
  const userId = await requireAuth();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'name or ingredientId is required' }, { status: 400 });

  // "2 tomatos" is saved as "Tomatoes" with a quantity of 2.
  const item = await addToShoppingList(userId, 'name' in body.data ? { text: body.data.name } : body.data);
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(item, { status: 201 });
}
