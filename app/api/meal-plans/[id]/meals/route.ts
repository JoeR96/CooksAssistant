import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/utils';
import { plannedMealQueries } from '@/lib/db/queries';
import { plannedMealStatusEnum } from '@/lib/db/schema';
import { quickSidesSchema } from '@/lib/quick-sides';
import { syncShoppingListAfterPlanChange } from '@/lib/services/shopping-list-generator';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireAuth();
  const { id } = await params;
  const body = await request.json();

  const { recipeId, scheduledDate, mealType, servings, quickSides, notes, status } = body;
  if (!recipeId || !scheduledDate || !mealType) {
    return NextResponse.json({ error: 'recipeId, scheduledDate, mealType are required' }, { status: 400 });
  }

  const meal = await plannedMealQueries.addMeal(id, userId, {
    recipeId,
    scheduledDate,
    mealType,
    servings: servings ?? 2,
    quickSides: quickSidesSchema.catch([]).parse(quickSides),
    notes: notes ?? null,
    status: plannedMealStatusEnum.enumValues.find((value) => value === status),
  });
  if (!meal) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
  await syncShoppingListAfterPlanChange(id, userId);
  return NextResponse.json(meal, { status: 201 });
}
