import { ingredientQueries, mealPlanQueries, shoppingListQueries } from '@/lib/db/queries';
import { Ingredient, MealPlanWithMeals, ShoppingListItem } from '@/lib/db/types';
import { today } from '@/lib/dates';
import type { IngredientAmount } from '@/lib/ingredients';
import { quickSides } from '@/lib/quick-sides';
import { formatAmounts } from '@/lib/shopping/quantities';

/**
 * Keeps the Shopping List in step with a Meal Plan.
 *
 * Each ingredient is one item however the recipes word it, with their amounts added up (the catalogue in `ingredients`).
 * Amounts are scaled from what the Recipe serves to the Planned Meal's servings. A Recipe that doesn't
 * say how many it serves is bought whole.
 */

interface PlannedIngredient {
  entry: Ingredient;
  amounts: IngredientAmount[];
  recipes: Map<string, string>;
}

/**
 * Ingredients still to buy, by catalogue entry. Meals already cooked or skipped, on days gone by, or after
 * the plan ends need nothing.
 */
async function ingredientsOf(plan: MealPlanWithMeals) {
  const found = new Map<string, PlannedIngredient>();
  const add = (entry: Ingredient, amount: IngredientAmount | null, times: number, meal: { id: string; title: string }) => {
    if (entry.key === 'water') return;
    const planned = found.get(entry.id) ?? { entry, amounts: [], recipes: new Map<string, string>() };
    if (amount) planned.amounts.push({ ...amount, amount: amount.amount * times });
    planned.recipes.set(meal.id, meal.title);
    found.set(entry.id, planned);
  };

  const meals = plan.meals.filter((meal) => meal.status === 'planned' && meal.scheduledDate >= today() && meal.scheduledDate <= plan.endDate);
  const links = await ingredientQueries.forRecipes([...new Set(meals.map((meal) => meal.recipe.id))]);
  for (const meal of meals) {
    const { id, title, servings } = meal.recipe;
    const times = servings ? meal.servings / servings : 1;
    for (const link of links.filter(({ recipeId }) => recipeId === id)) {
      const optional = /\boptional\b/i.test(meal.recipe.ingredients[link.line] ?? '');
      // Someone else's recipe points at their catalogue, so find the same thing in this user's.
      const entry = link.ingredient.userId === plan.userId ? link.ingredient : await ingredientQueries.findOrCreate(plan.userId, link.ingredient.name);
      add(entry, link.amount === null ? null : { amount: link.amount, unit: link.unit }, times, { id, title: optional ? `${title} (optional)` : title });
    }
    const extras = quickSides(meal.quickSides).flatMap((side) => side.ingredients);
    const entries = await ingredientQueries.findOrCreateAll(plan.userId, extras.map(({ name }) => name));
    extras.forEach(({ amount, unit = '' }, index) => add(entries[index], amount === undefined ? null : { amount, unit }, meal.servings, { id, title }));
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
      ? [...(await ingredientsOf(latest)).values()].map(({ entry, amounts, recipes }) => ({
          ingredientId: entry.id,
          name: entry.name,
          quantity: formatAmounts(amounts),
          recipeId: recipes.size === 1 ? [...recipes.keys()][0] : null,
        }))
      : [];
  });
  return true;
}

/**
 * Call after a Meal Plan's meals change. If the list belongs to another plan, this one only takes over
 * once that has ended.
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

export interface ShoppingItemView extends Pick<ShoppingListItem, 'id' | 'ingredientId' | 'name' | 'quantity' | 'checked' | 'fromPlan' | 'builtFor' | 'needed'> {
  recipes: string[];
  /** From the catalogue. Null or false for things that aren't in it. */
  aisle: string | null;
  pantry: boolean;
  freezer: boolean;
}

export interface ShoppingView {
  planName: string | null;
  items: ShoppingItemView[];
}

/** The current list, with the recipes each planned item is for. */
export async function getShoppingView(userId: string): Promise<ShoppingView> {
  const list = await shoppingListQueries.getCurrent(userId);
  if (!list) return { planName: null, items: [] };

  const [plan, catalogue] = await Promise.all([
    list.mealPlanId ? mealPlanQueries.getById(list.mealPlanId, userId) : null,
    ingredientQueries.list(userId),
  ]);
  const planned = plan ? await ingredientsOf(plan) : null;
  const entries = new Map(catalogue.map((entry) => [entry.id, entry]));

  return {
    planName: plan?.name ?? null,
    items: list.items.map(({ id, ingredientId, name, quantity, checked, fromPlan, builtFor, needed }) => ({
      id,
      ingredientId,
      name,
      quantity,
      checked,
      fromPlan,
      builtFor,
      needed,
      recipes: fromPlan && ingredientId ? [...(planned?.get(ingredientId)?.recipes.values() ?? [])] : [],
      aisle: (ingredientId && entries.get(ingredientId)?.aisle) || null,
      pantry: (ingredientId && entries.get(ingredientId)?.pantry) || false,
      freezer: (ingredientId && entries.get(ingredientId)?.freezer) || false,
    })),
  };
}

/** Adds what the user typed, or an entry picked from the catalogue, creating the list if there is none. */
export async function addToShoppingList(userId: string, wanted: { text: string } | { ingredientId: string }): Promise<ShoppingItemView | null> {
  const found = 'text' in wanted
    ? await ingredientQueries.match(userId, wanted.text)
    : await ingredientQueries.getById(wanted.ingredientId, userId).then((entry) => entry && { entry, amount: null });
  if (!found && !('text' in wanted)) return null;

  const list = await shoppingListQueries.getCurrent(userId)
    ?? await shoppingListQueries.create({ userId, name: 'Shopping List', mealPlanId: null });
  const item = await shoppingListQueries.addItem(list.id, userId, {
    ingredientId: found?.entry.id ?? null,
    name: found?.entry.name ?? ('text' in wanted ? wanted.text : ''),
    quantity: found?.amount ? formatAmounts([found.amount]) : null,
  });
  return item && { ...item, recipes: [], aisle: found?.entry.aisle ?? null, pantry: found?.entry.pantry ?? false, freezer: found?.entry.freezer ?? false };
}
