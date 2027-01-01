import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { isDay } from '@/lib/dates';
import { plannedMealQueries } from '@/lib/db/queries';
import { mealTypeEnum, plannedMealStatusEnum } from '@/lib/db/schema';
import { quickSidesSchema } from '@/lib/quick-sides';
import { unplanMeals } from '@/lib/services/meal-planning';
import { syncShoppingListAfterPlanChange } from '@/lib/services/shopping-list-generator';

type Context = { params: Promise<{ id: string; mealId: string }> };

const updateSchema = z.object({
  status: z.enum(plannedMealStatusEnum.enumValues),
  servings: z.int().min(1).max(50),
  quickSides: quickSidesSchema,
  notes: z.string().nullable(),
  scheduledDate: z.string().refine(isDay),
  mealType: z.enum(mealTypeEnum.enumValues),
}).partial().refine((updates) => Object.keys(updates).length > 0);

export async function PATCH(request: NextRequest, { params }: Context) {
  const userId = await requireAuth();
  const { mealId } = await params;
  const updates = updateSchema.safeParse(await request.json().catch(() => null));
  if (!updates.success) return NextResponse.json({ error: 'Nothing valid to update' }, { status: 400 });

  const meal = await plannedMealQueries.update(mealId, userId, updates.data);
  if (!meal) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await syncShoppingListAfterPlanChange(meal.mealPlanId, userId);
  return NextResponse.json(meal);
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  const userId = await requireAuth();
  const { mealId } = await params;
  const removed = await unplanMeals(userId, [mealId]);
  if (removed.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
