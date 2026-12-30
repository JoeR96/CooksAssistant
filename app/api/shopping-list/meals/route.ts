import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { shoppingListQueries } from '@/lib/db/queries';
import { getShoppingView } from '@/lib/services/shopping-list-generator';

const bodySchema = z.object({
  meal: z.string().trim().min(1).max(255),
  items: z.array(z.object({
    name: z.string().trim().min(1).max(255),
    quantity: z.string().trim().min(1).max(30).nullable(),
  })).min(1).max(50),
});

/** Puts a Built Meal's ingredients on the current list and returns the whole list. */
export async function POST(request: NextRequest) {
  const userId = await requireAuth();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'meal and items must be valid' }, { status: 400 });

  await shoppingListQueries.addBuiltMeal(userId, body.data.meal, body.data.items);
  const { items } = await getShoppingView(userId);
  return NextResponse.json(items, { status: 201 });
}
