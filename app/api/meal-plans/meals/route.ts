import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { isDay, today } from '@/lib/dates';
import { isForeignKeyError } from '@/lib/db/errors';
import { mealTypeEnum } from '@/lib/db/schema';
import { MAX_PLAN_DAYS } from '@/lib/meal-slots';
import { quickSidesSchema } from '@/lib/quick-sides';
import { planMeals } from '@/lib/services/meal-planning';

const bodySchema = z.object({
  recipeId: z.uuid(),
  // Every place to plan it, such as the same lunch on three days.
  slots: z.array(z.object({ day: z.string().refine(isDay), mealType: z.enum(mealTypeEnum.enumValues) })).min(1).max(MAX_PLAN_DAYS * 4),
  servings: z.int().min(1).max(50).default(2),
  // Sides without a Recipe, eaten with this one.
  quickSides: quickSidesSchema.default([]),
  // Sides to plan with it, in the same slot.
  sideRecipeIds: z.array(z.uuid()).max(10).default([]),
});

/** Plans a Recipe in one or more slots, with any sides. Days the current plan doesn't reach are added to it. */
export async function POST(request: NextRequest) {
  const userId = await requireAuth();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: 'recipeId, slots and servings must be valid' }, { status: 400 });
  }

  const { recipeId, sideRecipeIds, quickSides, servings, slots } = body.data;
  if (slots.some(({ day }) => day < today())) return NextResponse.json({ error: 'That day has passed' }, { status: 400 });

  try {
    const meals = await planMeals(userId, slots.flatMap(({ day, mealType }) => {
      const slot = { scheduledDate: day, mealType, servings };
      return [{ ...slot, recipeId, quickSides }, ...sideRecipeIds.map((id) => ({ ...slot, recipeId: id }))];
    }));
    return NextResponse.json(meals, { status: 201 });
  } catch (error) {
    if (isForeignKeyError(error)) return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
    throw error;
  }
}
