import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { addDays, isDay, weekPlanName, weekStart } from '@/lib/dates';
import { isForeignKeyError } from '@/lib/db/errors';
import { mealPlanQueries, plannedMealQueries } from '@/lib/db/queries';
import { mealTypeEnum } from '@/lib/db/schema';
import { syncShoppingListAfterPlanChange } from '@/lib/services/shopping-list-generator';

const bodySchema = z.object({
  recipeId: z.uuid(),
  scheduledDate: z.string().refine(isDay),
  mealType: z.enum(mealTypeEnum.enumValues),
  servings: z.int().min(1).max(50).default(2),
});

/** Plans a Recipe for a day, creating that week's Meal Plan if this is its first meal. */
export async function POST(request: NextRequest) {
  const userId = await requireAuth();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: 'recipeId, scheduledDate, mealType and servings must be valid' }, { status: 400 });
  }

  const startDate = weekStart(body.data.scheduledDate);
  const plan = await mealPlanQueries.findOrCreate({
    userId,
    name: weekPlanName(startDate),
    startDate,
    endDate: addDays(startDate, 6),
  });

  try {
    const meal = await plannedMealQueries.addMeal(plan.id, userId, body.data);
    await syncShoppingListAfterPlanChange(plan.id, userId);
    return NextResponse.json(meal, { status: 201 });
  } catch (error) {
    if (isForeignKeyError(error)) return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
    throw error;
  }
}
