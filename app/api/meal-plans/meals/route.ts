import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { addDays, isDay, weekPlanName, weekStart } from '@/lib/dates';
import { isForeignKeyError } from '@/lib/db/errors';
import { mealPlanQueries, plannedMealQueries } from '@/lib/db/queries';
import { mealTypeEnum } from '@/lib/db/schema';
import { quickSidesSchema } from '@/lib/quick-sides';
import { syncShoppingListAfterPlanChange } from '@/lib/services/shopping-list-generator';

const bodySchema = z.object({
  recipeId: z.uuid(),
  scheduledDate: z.string().refine(isDay),
  mealType: z.enum(mealTypeEnum.enumValues),
  servings: z.int().min(1).max(50).default(2),
  // Sides without a Recipe, eaten with this one.
  quickSides: quickSidesSchema.default([]),
  // Sides to plan with it, in the same slot.
  sideRecipeIds: z.array(z.uuid()).max(10).default([]),
});

/** Every meal planned between two days, whichever Meal Plan holds it. */
export async function GET(request: NextRequest) {
  const userId = await requireAuth();
  const { searchParams } = new URL(request.url);
  const [from, to] = [searchParams.get('from'), searchParams.get('to')];
  if (!isDay(from) || !isDay(to)) return NextResponse.json({ error: 'from and to must be dates' }, { status: 400 });
  return NextResponse.json(await plannedMealQueries.listBetween(userId, from, to));
}

/** Plans a Recipe for a day, with any sides, creating that week's Meal Plan if this is its first meal. */
export async function POST(request: NextRequest) {
  const userId = await requireAuth();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: 'recipeId, scheduledDate, mealType and servings must be valid' }, { status: 400 });
  }

  const { recipeId, sideRecipeIds, quickSides, ...slot } = body.data;
  const startDate = weekStart(slot.scheduledDate);
  const plan = await mealPlanQueries.findOrCreate({
    userId,
    name: weekPlanName(startDate),
    startDate,
    endDate: addDays(startDate, 6),
  });

  try {
    const meals = await plannedMealQueries.addMeals(plan.id, userId, [
      { ...slot, recipeId, quickSides },
      ...sideRecipeIds.map((id) => ({ ...slot, recipeId: id })),
    ]);
    await syncShoppingListAfterPlanChange(plan.id, userId);
    return NextResponse.json(meals, { status: 201 });
  } catch (error) {
    if (isForeignKeyError(error)) return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
    throw error;
  }
}
