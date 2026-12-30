import { eq, and, or, desc, ilike, asc, sql, inArray, gte, lte } from 'drizzle-orm';
import { correctSpelling } from '@/lib/ingredients';
import { readItem } from '@/lib/shopping/lines';
import { addQuantities, needsMore } from '@/lib/shopping/quantities';
import { db } from './index';
import { recipes, recipeNotes, mealPlans, plannedMeals, shoppingLists, shoppingListItems, connectorKeys } from './schema';
import {
  Recipe, NewRecipe,
  RecipeNote, NewRecipeNote,
  MealType, Course,
  MealPlan, NewMealPlan, MealPlanWithMeals, PlannedMealWithTitle,
  PlannedMeal, NewPlannedMeal, PlannedMealStatus,
  ShoppingList, NewShoppingList, ShoppingListWithItems,
  ShoppingListItem, NewShoppingListItem,
} from './types';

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

  async create(recipe: NewRecipe): Promise<Recipe> {
    const result = await db.insert(recipes).values(withTidyIngredients(recipe)).returning();
    return result[0];
  },

  async update(id: string, userId: string, updates: Partial<NewRecipe>): Promise<Recipe | null> {
    const result = await db.update(recipes)
      .set({ ...withTidyIngredients(updates), updatedAt: new Date() })
      .where(and(eq(recipes.id, id), eq(recipes.createdBy, userId)))
      .returning();
    return result[0] || null;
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

  async findOrCreate(plan: NewMealPlan): Promise<MealPlan> {
    return db.transaction(async (tx) => {
      // Two quick taps must not create the same week twice.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`meal-plan:${plan.userId}:${plan.startDate}`}))`);
      const existing = await tx.select()
        .from(mealPlans)
        .where(and(eq(mealPlans.userId, plan.userId), eq(mealPlans.startDate, plan.startDate), eq(mealPlans.endDate, plan.endDate)))
        .orderBy(asc(mealPlans.createdAt))
        .limit(1);
      if (existing[0]) return existing[0];
      const created = await tx.insert(mealPlans).values(plan).returning();
      return created[0];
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
  /** Every meal the user has planned from one day to another, whichever Meal Plan holds it. Sides come last in their slot. */
  async listBetween(userId: string, startDate: string, endDate: string): Promise<PlannedMealWithTitle[]> {
    const rows = await db.select({ meal: plannedMeals, title: recipes.title, course: recipes.course })
      .from(plannedMeals)
      .innerJoin(mealPlans, eq(plannedMeals.mealPlanId, mealPlans.id))
      .innerJoin(recipes, eq(plannedMeals.recipeId, recipes.id))
      .where(and(eq(mealPlans.userId, userId), gte(plannedMeals.scheduledDate, startDate), lte(plannedMeals.scheduledDate, endDate)))
      .orderBy(asc(plannedMeals.scheduledDate), asc(plannedMeals.mealType), asc(recipes.course), asc(plannedMeals.createdAt));
    return rows.map(({ meal, title, course }) => ({ ...meal, title, course }));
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

  async remove(id: string, userId: string): Promise<boolean> {
    const meal = await db.select({ meal: plannedMeals })
      .from(plannedMeals)
      .innerJoin(mealPlans, eq(plannedMeals.mealPlanId, mealPlans.id))
      .where(and(eq(plannedMeals.id, id), eq(mealPlans.userId, userId)))
      .limit(1);
    if (!meal[0]) return false;

    const result = await db.delete(plannedMeals).where(eq(plannedMeals.id, id)).returning();
    return result.length > 0;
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
    loadItems: () => Promise<{ name: string; quantity: string | null; recipeId: string | null }[]>,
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
      const keyFor = (name: string, quantity: string | null) => readItem({ name, quantity, fromPlan: true }).key;
      const rows = new Map<string, ShoppingListItem[]>();
      for (const row of existing) {
        const key = keyFor(row.name, row.quantity);
        rows.set(key, [...(rows.get(key) ?? []), row]);
      }

      const kept = new Set<string>();
      const missing: typeof items = [];
      for (const item of items) {
        const [row, ...repeats] = rows.get(keyFor(item.name, item.quantity)) ?? [];
        if (!row) {
          missing.push(item);
          continue;
        }
        kept.add(row.id);
        const had = [row, ...repeats].map((one) => readItem(one).quantity).reduce(addQuantities, null);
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

      for (const item of items) {
        const { key } = readItem({ ...item, fromPlan: false });
        const same = waiting.find((other) => readItem(other).key === key);
        if (same) {
          await tx.update(shoppingListItems)
            .set({
              quantity: addQuantities(readItem(same).quantity, item.quantity)?.slice(0, 100) ?? null,
              name: readItem(same).name,
              builtFor: [...new Set([...same.builtFor, meal])],
            })
            .where(eq(shoppingListItems.id, same.id));
        } else {
          await tx.insert(shoppingListItems).values({ ...item, shoppingListId: list.id, builtFor: [meal] });
        }
      }
    });
  },

  async updateItem(itemId: string, userId: string, updates: Partial<Pick<ShoppingListItem, 'name' | 'quantity' | 'checked' | 'needed'>>): Promise<ShoppingListItem | null> {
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
