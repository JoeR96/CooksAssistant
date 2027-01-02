import { eq, and, or, desc, ilike, asc, sql, inArray, gte, lte, isNull } from 'drizzle-orm';
import { correctSpelling, nameKey } from '@/lib/ingredients';
import { catalogueMatcher, noteFor, type Match } from '@/lib/ingredients/match';
import { aisleFor } from '@/lib/shopping/aisles';
import { isCupboard } from '@/lib/shopping/cupboard';
import { itemKey } from '@/lib/shopping/lines';
import { addQuantities, formatAmounts, needsMore } from '@/lib/shopping/quantities';
import { portionNutrition } from '@/lib/recipe-nutrition';
import { db } from './index';
import { ingredients, recipeIngredients, recipes, recipeNotes, mealPlans, plannedMeals, shoppingLists, shoppingListItems, connectorKeys } from './schema';
import {
  Ingredient, RecipeIngredient,
  Recipe, NewRecipe,
  RecipeNote, NewRecipeNote,
  MealType, Course,
  MealPlan, NewMealPlan, MealPlanWithMeals, PlannedMealWithTitle,
  PlannedMeal, NewPlannedMeal, PlannedMealStatus,
  ShoppingList, NewShoppingList, ShoppingListWithItems,
  ShoppingListItem, NewShoppingListItem,
} from './types';

// === Ingredient catalogue ===

type Connection = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

const entriesOf = (on: Connection, userId: string) => on.select().from(ingredients).where(eq(ingredients.userId, userId));

/** Adds the names the catalogue lacks and returns an entry for every match. The aisle and pantry mark start as a guess, which the user can change. */
async function entriesFor(on: Connection, userId: string, matches: Match[]): Promise<Ingredient[]> {
  const wanted = new Map(matches.filter((match) => !match.entry).map(({ name }) => [nameKey(name).slice(0, 255), name.slice(0, 255)]));
  if (wanted.size > 0) {
    await on.insert(ingredients)
      .values([...wanted].map(([key, name]) => ({ userId, key, name, aisle: aisleFor(name), pantry: isCupboard(name) })))
      .onConflictDoNothing();
  }
  const byKey = wanted.size > 0
    ? new Map((await on.select().from(ingredients).where(and(eq(ingredients.userId, userId), inArray(ingredients.key, [...wanted.keys()])))).map((entry) => [entry.key, entry]))
    : new Map<string, Ingredient>();
  return matches.map((match) => match.entry ?? byKey.get(nameKey(match.name).slice(0, 255))!);
}

/**
 * Links each line of a recipe to the catalogue. `chosen` names the entry for a line when the writer said which it is.
 * A line that hasn't changed keeps its links, so an earlier choice survives an edit elsewhere in the recipe.
 */
async function linkRecipe(on: Connection, recipe: Pick<Recipe, 'id' | 'createdBy' | 'ingredients'>, before: string[] = [], chosen: (string | undefined)[] = []): Promise<void> {
  const old = await on.select().from(recipeIngredients).where(eq(recipeIngredients.recipeId, recipe.id));
  await on.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, recipe.id));

  const matcher = catalogueMatcher(await entriesOf(on, recipe.createdBy));
  const kept: (typeof recipeIngredients.$inferInsert)[] = [];
  const found: { line: number; text: string; match: Match; isOnlyOne: boolean }[] = [];
  recipe.ingredients.forEach((text, line) => {
    const name = chosen[line];
    const same = name ? [] : old.filter((link) => before[link.line] === text && link.line === before.indexOf(text));
    if (same.length > 0) {
      kept.push(...same.map(({ ingredientId, amount, unit, note }) => ({ recipeId: recipe.id, ingredientId, line, amount, unit, note })));
      return;
    }
    const read = matcher.byLine(text);
    const matches = name ? [{ ...matcher.byName(name), amount: read[0]?.amount ?? null }] : read;
    found.push(...matches.map((match) => ({ line, text, match, isOnlyOne: matches.length === 1 })));
  });

  const entries = await entriesFor(on, recipe.createdBy, found.map(({ match }) => match));
  const links = [
    ...kept,
    ...found.map(({ line, text, match, isOnlyOne }, index) => ({
      recipeId: recipe.id,
      ingredientId: entries[index].id,
      line,
      amount: match.amount?.amount ?? null,
      unit: match.amount?.unit ?? '',
      note: noteFor(text, entries[index].name, isOnlyOne),
    })),
  ];
  if (links.length > 0) await on.insert(recipeIngredients).values(links);
}

export interface CatalogueEntry extends Ingredient {
  recipes: { id: string; title: string }[];
}

export const ingredientQueries = {
  /** The user's catalogue by name, with the recipes that use each entry. */
  async list(userId: string): Promise<CatalogueEntry[]> {
    const [entries, uses] = await Promise.all([
      entriesOf(db, userId).orderBy(asc(ingredients.name)),
      db.selectDistinct({ ingredientId: recipeIngredients.ingredientId, id: recipes.id, title: recipes.title })
        .from(recipeIngredients)
        .innerJoin(recipes, eq(recipeIngredients.recipeId, recipes.id))
        .where(eq(recipes.createdBy, userId))
        .orderBy(asc(recipes.title)),
    ]);
    return entries.map((entry) => ({ ...entry, recipes: uses.filter((use) => use.ingredientId === entry.id).map(({ id, title }) => ({ id, title })) }));
  },

  async getById(id: string, userId: string): Promise<Ingredient | null> {
    const result = await db.select().from(ingredients).where(and(eq(ingredients.id, id), eq(ingredients.userId, userId))).limit(1);
    return result[0] ?? null;
  },

  /** The entry for a name, added if the catalogue has nothing that fits. */
  async findOrCreate(userId: string, name: string): Promise<Ingredient> {
    const match = catalogueMatcher(await entriesOf(db, userId)).byName(name);
    return (await entriesFor(db, userId, [match]))[0];
  },

  /** Entries for many names at once, in the same order. */
  async findOrCreateAll(userId: string, names: string[]): Promise<Ingredient[]> {
    if (names.length === 0) return [];
    const matcher = catalogueMatcher(await entriesOf(db, userId));
    return entriesFor(db, userId, names.map(matcher.byName));
  },

  /** What some typed text means, or null for things that aren't food the app or the catalogue knows, such as kitchen roll. */
  async match(userId: string, text: string): Promise<{ entry: Ingredient; amount: Match['amount'] } | null> {
    const matches = catalogueMatcher(await entriesOf(db, userId)).byLine(text);
    if (matches.length !== 1 || !(matches[0].entry || matches[0].known)) return null;
    return { entry: (await entriesFor(db, userId, matches))[0], amount: matches[0].amount };
  },

  /** The catalogue entries each recipe uses, line by line. */
  async forRecipes(recipeIds: string[]): Promise<RecipeIngredient[]> {
    if (recipeIds.length === 0) return [];
    const rows = await db.select({ link: recipeIngredients, ingredient: ingredients })
      .from(recipeIngredients)
      .innerJoin(ingredients, eq(recipeIngredients.ingredientId, ingredients.id))
      .where(inArray(recipeIngredients.recipeId, recipeIds))
      .orderBy(asc(recipeIngredients.line), asc(ingredients.name));
    return rows.map(({ link: { recipeId, ingredientId, line, amount, unit, note }, ingredient }) => ({ recipeId, ingredientId, line, amount, unit, note, ingredient }));
  },

  /**
   * Changes an entry. A new name that another entry already has merges this one into it: its recipes and
   * shopping items move over, and its names are remembered, so the duplicate doesn't come back.
   * Marking it as kept in the freezer takes it out of the pantry, and the other way round.
   */
  async update(id: string, userId: string, updates: Partial<Pick<Ingredient, 'name' | 'aisle' | 'pantry' | 'freezer' | 'otherNames' | 'label'>>): Promise<Ingredient | null> {
    return db.transaction(async (tx) => {
      const all = await entriesOf(tx, userId).for('update');
      const entry = all.find((one) => one.id === id);
      if (!entry) return null;

      const name = updates.name ?? entry.name;
      const key = nameKey(name).slice(0, 255);
      const target = all.find((one) => one.id !== id && one.key === key);
      const into = target ?? entry;
      const names = [...into.otherNames, ...(updates.otherNames ?? []), ...(target ? entry.otherNames : []), ...(key === entry.key ? [] : [entry.name])];
      const otherNames = [...new Map(names.map((other) => [nameKey(other), other])).entries()].filter(([other]) => other !== key).map(([, other]) => other);

      if (target) {
        // The recipe goes on saying "light mayonnaise" beside the name it now shares.
        await tx.update(recipeIngredients)
          .set({ ingredientId: target.id, note: sql`concat_ws(', ', ${entry.name}::text, ${recipeIngredients.note})` })
          .where(eq(recipeIngredients.ingredientId, id));
        await tx.update(shoppingListItems).set({ ingredientId: target.id, name: target.name }).where(eq(shoppingListItems.ingredientId, id));
        await tx.delete(ingredients).where(eq(ingredients.id, id));
      } else if (name !== entry.name) {
        await tx.update(shoppingListItems).set({ name }).where(eq(shoppingListItems.ingredientId, id));
      }
      const result = await tx.update(ingredients)
        .set({ ...(target ? {} : { name, key }), aisle: updates.aisle, pantry: updates.freezer ? false : updates.pantry, freezer: updates.pantry && !updates.freezer ? false : updates.freezer, otherNames, label: updates.label === undefined ? into.label ?? entry.label : updates.label })
        .where(eq(ingredients.id, into.id))
        .returning();
      return result[0];
    });
  },

  /** Throws a foreign key error while a recipe still uses it. */
  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(ingredients).where(and(eq(ingredients.id, id), eq(ingredients.userId, userId))).returning();
    return result.length > 0;
  },

  /** Links recipes and shopping items saved before the catalogue existed. Does nothing once they are all linked. */
  async linkOlderData(): Promise<void> {
    const unlinked = await db.select({ recipe: recipes }).from(recipes)
      .leftJoin(recipeIngredients, eq(recipeIngredients.recipeId, recipes.id))
      .where(isNull(recipeIngredients.id));
    for (const { recipe } of unlinked) await db.transaction((tx) => linkRecipe(tx, recipe));

    const items = await db.select({ item: shoppingListItems, userId: shoppingLists.userId }).from(shoppingListItems)
      .innerJoin(shoppingLists, eq(shoppingListItems.shoppingListId, shoppingLists.id))
      .where(isNull(shoppingListItems.ingredientId));
    for (const { item, userId } of items) {
      const found = await this.match(userId, item.name);
      if (!found) continue;
      const quantity = item.quantity ?? (found.amount && formatAmounts([found.amount]));
      await db.update(shoppingListItems).set({ ingredientId: found.entry.id, name: found.entry.name, quantity }).where(eq(shoppingListItems.id, item.id));
    }
  },
};

// === Recipes ===

/** Every way of saving a recipe goes through here, so its ingredients are spelt the same everywhere. */
const withTidyIngredients = <T extends Partial<NewRecipe>>(recipe: T): T =>
  recipe.ingredients ? { ...recipe, ingredients: recipe.ingredients.map(correctSpelling) } : recipe;

export const recipeQueries = {
  async getByUserId(userId: string): Promise<Recipe[]> {
    return db.select().from(recipes).where(eq(recipes.createdBy, userId)).orderBy(desc(recipes.createdAt));
  },

  async getAllPublic(): Promise<Recipe[]> {
    return db.select().from(recipes).orderBy(desc(recipes.createdAt));
  },

  /** Filters by meal type, course and search term together. Leave out `userId` to search everyone's recipes. */
  async find({ userId, mealType, course, term }: { userId?: string; mealType?: MealType; course?: Course; term?: string }): Promise<Recipe[]> {
    const pattern = `%${term}%`;
    return db.select()
      .from(recipes)
      .where(and(
        userId ? eq(recipes.createdBy, userId) : undefined,
        mealType ? eq(recipes.mealType, mealType) : undefined,
        course ? eq(recipes.course, course) : undefined,
        term
          ? or(
              ilike(recipes.title, pattern),
              ilike(recipes.description, pattern),
              sql`exists (select 1 from json_array_elements_text(${recipes.tags}) as tag where tag ilike ${pattern})`,
              sql`exists (select 1 from json_array_elements_text(${recipes.ingredients}) as ingredient where ingredient ilike ${pattern})`,
            )
          : undefined,
      ))
      .orderBy(desc(recipes.createdAt));
  },

  async getById(id: string, userId: string): Promise<Recipe | null> {
    const result = await db.select()
      .from(recipes)
      .where(and(eq(recipes.id, id), eq(recipes.createdBy, userId)))
      .limit(1);
    return result[0] || null;
  },

  async getByIdPublic(id: string): Promise<Recipe | null> {
    const result = await db.select().from(recipes).where(eq(recipes.id, id)).limit(1);
    return result[0] || null;
  },

  /** `chosen` can name the catalogue entry for each ingredient line. Lines without one are matched from their text. */
  async create(recipe: NewRecipe, chosen?: (string | undefined)[]): Promise<Recipe> {
    return db.transaction(async (tx) => {
      const result = await tx.insert(recipes).values(withTidyIngredients(recipe)).returning();
      await linkRecipe(tx, result[0], [], chosen);
      return result[0];
    });
  },

  async update(id: string, userId: string, updates: Partial<NewRecipe>, chosen?: (string | undefined)[]): Promise<Recipe | null> {
    return db.transaction(async (tx) => {
      const mine = and(eq(recipes.id, id), eq(recipes.createdBy, userId));
      const [before] = await tx.select().from(recipes).where(mine).for('update');
      if (!before) return null;
      const result = await tx.update(recipes).set({ ...withTidyIngredients(updates), updatedAt: new Date() }).where(mine).returning();
      if (updates.ingredients) await linkRecipe(tx, result[0], before.ingredients, chosen);
      return result[0];
    });
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(recipes)
      .where(and(eq(recipes.id, id), eq(recipes.createdBy, userId)))
      .returning();
    return result.length > 0;
  },
};

// === Recipe Notes ===

export const recipeNotesQueries = {
  async getByRecipeId(recipeId: string, userId: string): Promise<RecipeNote[]> {
    return db.select()
      .from(recipeNotes)
      .where(and(eq(recipeNotes.recipeId, recipeId), eq(recipeNotes.userId, userId)))
      .orderBy(desc(recipeNotes.createdAt));
  },

  async create(note: NewRecipeNote): Promise<RecipeNote> {
    const result = await db.insert(recipeNotes).values(note).returning();
    return result[0];
  },

  async update(id: string, userId: string, updates: Partial<NewRecipeNote>): Promise<RecipeNote | null> {
    const result = await db.update(recipeNotes)
      .set(updates)
      .where(and(eq(recipeNotes.id, id), eq(recipeNotes.userId, userId)))
      .returning();
    return result[0] || null;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(recipeNotes)
      .where(and(eq(recipeNotes.id, id), eq(recipeNotes.userId, userId)))
      .returning();
    return result.length > 0;
  },
};

// === Meal Planning ===

export const mealPlanQueries = {
  async listByUser(userId: string): Promise<MealPlan[]> {
    return db.select()
      .from(mealPlans)
      .where(eq(mealPlans.userId, userId))
      .orderBy(desc(mealPlans.startDate));
  },

  async getById(id: string, userId: string): Promise<MealPlanWithMeals | null> {
    const planResult = await db.select()
      .from(mealPlans)
      .where(and(eq(mealPlans.id, id), eq(mealPlans.userId, userId)))
      .limit(1);

    if (!planResult[0]) return null;

    const mealsResult = await db.select({
      meal: plannedMeals,
      recipe: {
        id: recipes.id,
        title: recipes.title,
        imageUrl: recipes.imageUrl,
        ingredients: recipes.ingredients,
        servings: recipes.servings,
      },
    })
      .from(plannedMeals)
      .innerJoin(recipes, eq(plannedMeals.recipeId, recipes.id))
      .where(eq(plannedMeals.mealPlanId, id))
      .orderBy(asc(plannedMeals.scheduledDate), asc(plannedMeals.mealType), asc(plannedMeals.createdAt));

    return {
      ...planResult[0],
      meals: mealsResult.map(r => ({ ...r.meal, recipe: r.recipe })),
    };
  },

  /** The plan that includes this day. */
  async getCovering(userId: string, day: string): Promise<MealPlan | null> {
    const result = await db.select().from(mealPlans)
      .where(and(eq(mealPlans.userId, userId), lte(mealPlans.startDate, day), gte(mealPlans.endDate, day)))
      .orderBy(asc(mealPlans.createdAt))
      .limit(1);
    return result[0] ?? null;
  },

  /**
   * Makes the plan that includes `from` end on `to`, or starts one. Meals the user already has on those
   * days in other plans move into it, so that one plan, and one shopping list, holds them all. Meals after
   * `to` are kept.
   */
  async setDays(userId: string, from: string, to: string, nameFor: (start: string, end: string) => string): Promise<MealPlan> {
    return db.transaction(async (tx) => {
      // Two quick taps must not start two plans.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`meal-plan:${userId}`}))`);
      const [existing] = await tx.select().from(mealPlans)
        .where(and(eq(mealPlans.userId, userId), lte(mealPlans.startDate, from), gte(mealPlans.endDate, from)))
        .orderBy(asc(mealPlans.createdAt))
        .limit(1);
      const [plan] = existing
        ? await tx.update(mealPlans)
            .set({ endDate: to, name: nameFor(existing.startDate, to), updatedAt: new Date() })
            .where(eq(mealPlans.id, existing.id))
            .returning()
        : await tx.insert(mealPlans).values({ userId, startDate: from, endDate: to, name: nameFor(from, to) }).returning();

      await tx.update(plannedMeals).set({ mealPlanId: plan.id }).where(and(
        gte(plannedMeals.scheduledDate, from),
        lte(plannedMeals.scheduledDate, to),
        inArray(plannedMeals.mealPlanId, tx.select({ id: mealPlans.id }).from(mealPlans).where(eq(mealPlans.userId, userId))),
      ));
      return plan;
    });
  },

  async create(plan: NewMealPlan): Promise<MealPlan> {
    const result = await db.insert(mealPlans).values(plan).returning();
    return result[0];
  },

  async update(id: string, userId: string, updates: Partial<NewMealPlan>): Promise<MealPlan | null> {
    const result = await db.update(mealPlans)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(eq(mealPlans.id, id), eq(mealPlans.userId, userId)))
      .returning();
    return result[0] || null;
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(mealPlans)
      .where(and(eq(mealPlans.id, id), eq(mealPlans.userId, userId)))
      .returning();
    return result.length > 0;
  },
};

export const plannedMealQueries = {
  /**
   * Every meal the user has planned from one day to another, whichever Meal Plan holds it. Sides come last in their slot.
   * Calories and protein the recipe doesn't have are worked out from its ingredients where they can be.
   */
  async listBetween(userId: string, startDate: string, endDate: string): Promise<PlannedMealWithTitle[]> {
    const rows = await db.select({ meal: plannedMeals, recipe: recipes })
      .from(plannedMeals)
      .innerJoin(mealPlans, eq(plannedMeals.mealPlanId, mealPlans.id))
      .innerJoin(recipes, eq(plannedMeals.recipeId, recipes.id))
      .where(and(eq(mealPlans.userId, userId), gte(plannedMeals.scheduledDate, startDate), lte(plannedMeals.scheduledDate, endDate)))
      .orderBy(asc(plannedMeals.scheduledDate), asc(plannedMeals.mealType), asc(recipes.course), asc(plannedMeals.createdAt));
    const unknown = new Set(rows.filter(({ recipe }) => recipe.calories === null && recipe.protein === null).map(({ recipe }) => recipe.id));
    const links = await ingredientQueries.forRecipes([...unknown]);
    return rows.map(({ meal, recipe }) => {
      const { calories, protein } = portionNutrition(recipe, links.filter((link) => link.recipeId === recipe.id));
      return { ...meal, title: recipe.title, course: recipe.course, calories, protein };
    });
  },

  async addMeal(planId: string, userId: string, meal: Omit<NewPlannedMeal, 'mealPlanId'>): Promise<PlannedMeal | null> {
    return (await this.addMeals(planId, userId, [meal]))?.[0] ?? null;
  },

  /** Adds them all or none, such as a main with its sides. Null if the plan isn't the user's. */
  async addMeals(planId: string, userId: string, meals: Omit<NewPlannedMeal, 'mealPlanId'>[]): Promise<PlannedMeal[] | null> {
    // Verify plan ownership
    const plan = await db.select().from(mealPlans)
      .where(and(eq(mealPlans.id, planId), eq(mealPlans.userId, userId)))
      .limit(1);
    if (!plan[0]) return null;

    return db.insert(plannedMeals)
      .values(meals.map((meal) => ({ ...meal, mealPlanId: planId })))
      .returning();
  },

  async update(id: string, userId: string, updates: Partial<Pick<PlannedMeal, 'status' | 'servings' | 'quickSides' | 'notes' | 'scheduledDate' | 'mealType'>>): Promise<PlannedMeal | null> {
    // Verify plan ownership via join
    const meal = await db.select({ meal: plannedMeals })
      .from(plannedMeals)
      .innerJoin(mealPlans, eq(plannedMeals.mealPlanId, mealPlans.id))
      .where(and(eq(plannedMeals.id, id), eq(mealPlans.userId, userId)))
      .limit(1);
    if (!meal[0]) return null;

    const result = await db.update(plannedMeals)
      .set(updates)
      .where(eq(plannedMeals.id, id))
      .returning();
    return result[0] || null;
  },

  async updateStatus(id: string, userId: string, status: PlannedMealStatus): Promise<PlannedMeal | null> {
    return this.update(id, userId, { status });
  },

  /** Returns the removed meal, or null if it isn't the user's. */
  async remove(id: string, userId: string): Promise<PlannedMeal | null> {
    const meal = await db.select({ meal: plannedMeals })
      .from(plannedMeals)
      .innerJoin(mealPlans, eq(plannedMeals.mealPlanId, mealPlans.id))
      .where(and(eq(plannedMeals.id, id), eq(mealPlans.userId, userId)))
      .limit(1);
    if (!meal[0]) return null;

    const result = await db.delete(plannedMeals).where(eq(plannedMeals.id, id)).returning();
    return result[0] ?? null;
  },
};

// === Shopping List ===

export const shoppingListQueries = {
  async getCurrent(userId: string): Promise<ShoppingListWithItems | null> {
    const listResult = await db.select()
      .from(shoppingLists)
      .where(eq(shoppingLists.userId, userId))
      .orderBy(desc(shoppingLists.updatedAt))
      .limit(1);

    if (!listResult[0]) return null;

    const itemsResult = await db.select()
      .from(shoppingListItems)
      .where(eq(shoppingListItems.shoppingListId, listResult[0].id))
      .orderBy(asc(shoppingListItems.name), asc(shoppingListItems.createdAt));

    return { ...listResult[0], items: itemsResult };
  },

  async create(list: NewShoppingList): Promise<ShoppingList> {
    const result = await db.insert(shoppingLists).values(list).returning();
    return result[0];
  },

  /**
   * Makes the list's planned items match what `loadItems` returns, one per ingredient. Items still wanted keep their row, so
   * ticks survive unless more is needed than was bought, and items the user typed in are left alone. Moving to a different plan starts it afresh: old planned
   * items and anything already ticked go.
   */
  async syncPlannedItems(
    userId: string,
    plan: Pick<MealPlan, 'id' | 'name'>,
    loadItems: () => Promise<{ ingredientId: string; name: string; quantity: string | null; recipeId: string | null }[]>,
  ): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`shopping-list:${userId}`}))`);
      // Read inside the lock, so that of two quick plan changes the later one always wins.
      const items = await loadItems();

      const current = await tx.select().from(shoppingLists)
        .where(eq(shoppingLists.userId, userId))
        .orderBy(desc(shoppingLists.updatedAt))
        .limit(1);
      const list = current[0]
        ?? (await tx.insert(shoppingLists).values({ userId, mealPlanId: plan.id, name: plan.name }).returning())[0];

      if (list.mealPlanId !== null && list.mealPlanId !== plan.id) {
        await tx.delete(shoppingListItems)
          .where(and(
            eq(shoppingListItems.shoppingListId, list.id),
            or(eq(shoppingListItems.fromPlan, true), eq(shoppingListItems.checked, true)),
          ));
      }

      const existing = await tx.select().from(shoppingListItems)
        .where(and(eq(shoppingListItems.shoppingListId, list.id), eq(shoppingListItems.fromPlan, true)));
      const rows = new Map<string, ShoppingListItem[]>();
      for (const row of existing) {
        const key = itemKey(row);
        rows.set(key, [...(rows.get(key) ?? []), row]);
      }

      const kept = new Set<string>();
      const missing: typeof items = [];
      for (const item of items) {
        const [row, ...repeats] = rows.get(item.ingredientId) ?? [];
        if (!row) {
          missing.push(item);
          continue;
        }
        kept.add(row.id);
        const had = [row, ...repeats].map((one) => one.quantity).reduce(addQuantities, null);
        const checked = row.checked && repeats.every((one) => one.checked) && !needsMore(had, item.quantity);
        if (row.name !== item.name || row.quantity !== item.quantity || row.recipeId !== item.recipeId || row.checked !== checked) {
          await tx.update(shoppingListItems).set({ ...item, checked }).where(eq(shoppingListItems.id, row.id));
        }
      }

      const stale = existing.filter((row) => !kept.has(row.id)).map((row) => row.id);
      if (stale.length > 0) await tx.delete(shoppingListItems).where(inArray(shoppingListItems.id, stale));
      if (missing.length > 0) {
        await tx.insert(shoppingListItems)
          .values(missing.map((item) => ({ ...item, shoppingListId: list.id, fromPlan: true })));
      }

      await tx.update(shoppingLists)
        .set({ mealPlanId: plan.id, name: plan.name, updatedAt: new Date() })
        .where(eq(shoppingLists.id, list.id));
    });
  },

  async addItem(listId: string, userId: string, item: Omit<NewShoppingListItem, 'shoppingListId'>): Promise<ShoppingListItem | null> {
    const list = await db.select().from(shoppingLists)
      .where(and(eq(shoppingLists.id, listId), eq(shoppingLists.userId, userId)))
      .limit(1);
    if (!list[0]) return null;

    const result = await db.insert(shoppingListItems)
      .values({ ...item, shoppingListId: listId })
      .returning();
    return result[0];
  },

  /**
   * Adds a Built Meal's ingredients, creating the list if there is none. One that is already waiting to be
   * bought gets the extra quantity. Planned items keep their own row, because `syncPlannedItems` rewrites
   * them, and the page shows both as one line.
   */
  async addBuiltMeal(userId: string, meal: string, items: { name: string; quantity: string | null }[]): Promise<void> {
    const entries = await ingredientQueries.findOrCreateAll(userId, items.map(({ name }) => name));
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`shopping-list:${userId}`}))`);
      const current = await tx.select().from(shoppingLists)
        .where(eq(shoppingLists.userId, userId))
        .orderBy(desc(shoppingLists.updatedAt))
        .limit(1);
      const list = current[0]
        ?? (await tx.insert(shoppingLists).values({ userId, mealPlanId: null, name: 'Shopping List' }).returning())[0];

      const waiting = await tx.select().from(shoppingListItems)
        .where(and(
          eq(shoppingListItems.shoppingListId, list.id),
          eq(shoppingListItems.fromPlan, false),
          eq(shoppingListItems.checked, false),
        ));

      for (const [index, { quantity }] of items.entries()) {
        const { id: ingredientId, name } = entries[index];
        const same = waiting.find((other) => other.ingredientId === ingredientId);
        if (same) {
          await tx.update(shoppingListItems)
            .set({
              quantity: addQuantities(same.quantity, quantity)?.slice(0, 100) ?? null,
              builtFor: [...new Set([...same.builtFor, meal])],
            })
            .where(eq(shoppingListItems.id, same.id));
        } else {
          await tx.insert(shoppingListItems).values({ ingredientId, name, quantity, shoppingListId: list.id, builtFor: [meal] });
        }
      }
    });
  },

  async updateItem(itemId: string, userId: string, updates: Partial<Pick<ShoppingListItem, 'quantity' | 'checked' | 'needed'>>): Promise<ShoppingListItem | null> {
    const item = await db.select({ item: shoppingListItems })
      .from(shoppingListItems)
      .innerJoin(shoppingLists, eq(shoppingListItems.shoppingListId, shoppingLists.id))
      .where(and(eq(shoppingListItems.id, itemId), eq(shoppingLists.userId, userId)))
      .limit(1);
    if (!item[0]) return null;

    const result = await db.update(shoppingListItems)
      .set(updates)
      .where(eq(shoppingListItems.id, itemId))
      .returning();
    return result[0] || null;
  },

  async deleteItem(itemId: string, userId: string): Promise<boolean> {
    const item = await db.select({ item: shoppingListItems })
      .from(shoppingListItems)
      .innerJoin(shoppingLists, eq(shoppingListItems.shoppingListId, shoppingLists.id))
      .where(and(eq(shoppingListItems.id, itemId), eq(shoppingLists.userId, userId)))
      .limit(1);
    if (!item[0]) return false;

    const result = await db.delete(shoppingListItems).where(eq(shoppingListItems.id, itemId)).returning();
    return result.length > 0;
  },
};

// === Claude connector ===

export const connectorKeyQueries = {
  async get(userId: string): Promise<{ createdAt: Date; lastUsedAt: Date | null } | null> {
    const result = await db.select({ createdAt: connectorKeys.createdAt, lastUsedAt: connectorKeys.lastUsedAt })
      .from(connectorKeys).where(eq(connectorKeys.userId, userId)).limit(1);
    return result[0] ?? null;
  },

  async delete(userId: string): Promise<void> {
    await db.delete(connectorKeys).where(eq(connectorKeys.userId, userId));
  },

  /** Replaces the user's key, so the old one stops working. */
  async set(userId: string, keyHash: string): Promise<void> {
    await db.insert(connectorKeys).values({ userId, keyHash })
      .onConflictDoUpdate({ target: connectorKeys.userId, set: { keyHash, createdAt: new Date(), lastUsedAt: null } });
  },

  /** The key's owner, noting that the key was used. */
  async use(keyHash: string): Promise<string | null> {
    const result = await db.update(connectorKeys).set({ lastUsedAt: new Date() })
      .where(eq(connectorKeys.keyHash, keyHash)).returning({ userId: connectorKeys.userId });
    return result[0]?.userId ?? null;
  },
};
