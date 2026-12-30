import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/utils';
import { shoppingListQueries } from '@/lib/db/queries';
import { readItem } from '@/lib/shopping/lines';

export async function POST(request: NextRequest) {
  const userId = await requireAuth();
  const body = await request.json();

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 255) : '';
  if (!name) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 });
  }

  // "2 tomatos" is saved as "Tomatoes" with a quantity of 2.
  const item = readItem({ name, quantity: typeof body.quantity === 'string' ? body.quantity : null, fromPlan: false });

  let list = await shoppingListQueries.getCurrent(userId);
  if (!list) {
    const created = await shoppingListQueries.create({ userId, name: 'Shopping List', mealPlanId: null });
    list = { ...created, items: [] };
  }

  const added = await shoppingListQueries.addItem(list.id, userId, {
    name: item.name,
    quantity: item.quantity,
    checked: false,
    recipeId: null,
  });
  return NextResponse.json(added, { status: 201 });
}
