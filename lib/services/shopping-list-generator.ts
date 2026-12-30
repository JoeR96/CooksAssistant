import { mealPlanQueries, shoppingListQueries } from '@/lib/db/queries';
import { MealPlanWithMeals, ShoppingListItem } from '@/lib/db/types';
import { today } from '@/lib/dates';
import { readIngredients, type IngredientAmount, type ReadIngredient } from '@/lib/ingredients';
import { MAX_NAME, readItem } from '@/lib/shopping/lines';
import { quickSides } from '@/lib/quick-sides';
import { formatAmounts } from '@/lib/shopping/quantities';

/**
 * Keeps the Shopping List in step with a Meal Plan.
 *
 * Each ingredient is one item however the recipes word it, with their amounts added up (`lib/ingredients`).
 * Amounts are scaled from what the Recipe serves to the Planned Meal's servings. A Recipe that doesn't
 * say how many it serves is bought whole.
 */

interface PlannedIngredient {
  name: string;
  amounts: IngredientAmount[];
  recipes: Map<string, string>;
}

/** Ingredients still to buy: meals already cooked or skipped need nothing. */
function ingredientsOf(plan: MealPlanWithMeals) {
  const found = new Map<string, PlannedIngredient>();
  const add = ({ key, name, amount }: ReadIngredient, times: number, meal: { id: string; title: string }) => {
    if (key === 'water') return;
    const entry = found.get(key) ?? { name: name.slice(0, MAX_NAME), amounts: [], recipes: new Map<string, string>() };
    if (amount) entry.amounts.push({ ...amount, amount: amount.amount * times });
    entry.recipes.set(meal.id, meal.title);
    found.set(key, entry);
  };

  for (const meal of plan.meals) {
    if (meal.status !== 'planned') continue;
    const { id, title, servings } = meal.recipe;
    const times = servings ? meal.servings / servings : 1;
    for (const line of meal.recipe.ingredients) {
      const optional = /\boptional\b/i.test(line);
      for (const read of readIngredients(line)) add(read, times, { id, title: optional ? `${title} (optional)` : title });
    }
    for (const { name, amount, unit = '' } of quickSides(meal.quickSides).flatMap((side) => side.ingredients)) {
      const [read] = readIngredients(name);
      add({ ...read, amount: amount === undefined ? null : { amount, unit } }, meal.servings, { id, title });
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
      ? [...ingredientsOf(latest).values()].map(({ name, amounts, recipes }) => ({
          name,
          quantity: formatAmounts(amounts),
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

export interface ShoppingItemView extends Pick<ShoppingListItem, 'id' | 'name' | 'quantity' | 'checked' | 'fromPlan' | 'builtFor' | 'needed'> {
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
    items: list.items.map(({ id, name, quantity, checked, fromPlan, builtFor, needed }) => ({
      id,
      name,
      quantity,
      checked,
      fromPlan,
      builtFor,
      needed,
      recipes: fromPlan ? [...(ingredients?.get(readItem({ name, quantity, fromPlan }).key)?.recipes.values() ?? [])] : [],
    })),
  };
}
