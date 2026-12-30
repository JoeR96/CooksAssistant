import { mealPlanQueries, shoppingListQueries } from '@/lib/db/queries';
import { MealPlanWithMeals, ShoppingListItem } from '@/lib/db/types';
import { today } from '@/lib/dates';

/**
 * Keeps the Shopping List in step with a Meal Plan.
 *
 * Limitation: recipes today store ingredients as free-form strings ("1 cup quinoa"),
 * so we cannot scale by serving count. We dedupe identical ingredient strings
 * (case-insensitive) across meals and emit them as-is. Quantity scaling is a
 * follow-up that requires migrating ingredients to a structured shape.
 */

const MAX_NAME = 255; // shopping_list_items.name

/** Ingredients still to buy: meals already cooked or skipped need nothing. */
function ingredientsOf(plan: MealPlanWithMeals) {
  const found = new Map<string, { name: string; recipes: Map<string, string> }>();
  for (const meal of plan.meals) {
    if (meal.status !== 'planned') continue;
    for (const ingredient of meal.recipe.ingredients) {
      const name = ingredient.trim().slice(0, MAX_NAME);
      if (!name) continue;
      const key = name.toLowerCase();
      const entry = found.get(key) ?? { name, recipes: new Map<string, string>() };
      entry.recipes.set(meal.recipe.id, meal.recipe.title);
      found.set(key, entry);
    }
  }
  return found;
}

/** Makes this plan the one the user is shopping for. Returns false if the plan isn't theirs. */
export async function shopForMealPlan(mealPlanId: string, userId: string): Promise<boolean> {
  const plan = await mealPlanQueries.getById(mealPlanId, userId);
  if (!plan) return false;

  await shoppingListQueries.syncPlannedItems(userId, plan, async () => {
    const latest = await mealPlanQueries.getById(mealPlanId, userId);
    return latest
      ? [...ingredientsOf(latest).values()].map(({ name, recipes }) => ({
          name,
          recipeId: recipes.size === 1 ? [...recipes.keys()][0] : null,
        }))
      : [];
  });
  return true;
}

/**
 * Call after a Meal Plan changes. Planning next week must not replace the list for the week being
 * shopped for, so another plan only takes over once the current one has ended.
 */
export async function syncShoppingListAfterPlanChange(mealPlanId: string, userId: string): Promise<void> {
  const list = await shoppingListQueries.getCurrent(userId);
  if (list?.mealPlanId && list.mealPlanId !== mealPlanId) {
    const shoppingFor = await mealPlanQueries.getById(list.mealPlanId, userId);
    if (shoppingFor && shoppingFor.endDate >= today()) return;
  }
  await shopForMealPlan(mealPlanId, userId);
}

/** Call after a Recipe's ingredients change. */
export async function refreshCurrentShoppingList(userId: string): Promise<void> {
  const list = await shoppingListQueries.getCurrent(userId);
  if (list?.mealPlanId) await shopForMealPlan(list.mealPlanId, userId);
}

export interface ShoppingItemView extends Pick<ShoppingListItem, 'id' | 'name' | 'quantity' | 'checked' | 'fromPlan' | 'builtFor'> {
  recipes: string[];
}

export interface ShoppingView {
  planName: string | null;
  items: ShoppingItemView[];
}

/** The current list, with the recipes each planned item is for. */
export async function getShoppingView(userId: string): Promise<ShoppingView> {
  const list = await shoppingListQueries.getCurrent(userId);
  if (!list) return { planName: null, items: [] };

  const plan = list.mealPlanId ? await mealPlanQueries.getById(list.mealPlanId, userId) : null;
  const ingredients = plan ? ingredientsOf(plan) : null;

  return {
    planName: plan?.name ?? null,
    items: list.items.map(({ id, name, quantity, checked, fromPlan, builtFor }) => ({
      id,
      name,
      quantity,
      checked,
      fromPlan,
      builtFor,
      recipes: fromPlan ? [...(ingredients?.get(name.toLowerCase())?.recipes.values() ?? [])] : [],
    })),
  };
}
