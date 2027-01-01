import { rangeLabel, today } from '@/lib/dates';
import { mealPlanQueries, plannedMealQueries } from '@/lib/db/queries';
import type { NewPlannedMeal, PlannedMeal } from '@/lib/db/types';
import { syncShoppingListAfterPlanChange } from '@/lib/services/shopping-list-generator';

// The meals are saved by the time this runs, so a problem with the list must not report the change as failed.
const syncList = (mealPlanId: string, userId: string) =>
  syncShoppingListAfterPlanChange(mealPlanId, userId).catch((error) => console.error('Error refreshing shopping list:', error));

/**
 * Plans meals from today on, all or none. Days the current plan doesn't reach are added to it, and meals
 * already planned stay. Throws a foreign key error if a Recipe doesn't exist.
 */
export async function planMeals(userId: string, meals: Omit<NewPlannedMeal, 'mealPlanId'>[]): Promise<PlannedMeal[]> {
  const now = today();
  const lastDay = meals.map((meal) => meal.scheduledDate).sort()[meals.length - 1];
  const current = await mealPlanQueries.getCovering(userId, now);
  const plan = current && current.endDate >= lastDay ? current : await mealPlanQueries.setDays(userId, now, lastDay, rangeLabel);
  const added = await plannedMealQueries.addMeals(plan.id, userId, meals);
  await syncList(plan.id, userId);
  return added ?? [];
}

/** Takes meals off the plan. Returns the ones that were there. */
export async function unplanMeals(userId: string, ids: string[]): Promise<PlannedMeal[]> {
  const removed: PlannedMeal[] = [];
  for (const id of new Set(ids)) {
    const meal = await plannedMealQueries.remove(id, userId);
    if (meal) removed.push(meal);
  }
  for (const planId of new Set(removed.map((meal) => meal.mealPlanId))) await syncList(planId, userId);
  return removed;
}
