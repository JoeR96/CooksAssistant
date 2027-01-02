import { pgTable, uuid, varchar, text, json, timestamp, boolean, pgEnum, integer, date, doublePrecision, index, uniqueIndex } from "drizzle-orm/pg-core";

/** Figures for 100g of the product the user buys. */
export interface IngredientLabel {
  /** Such as "MyProtein Impact Whey". */
  product?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Grams in one scoop. */
  scoop?: number;
}

// Enums
export const mealTypeEnum = pgEnum('meal_type', ['breakfast', 'lunch', 'dinner', 'snack', 'other']);
export const courseEnum = pgEnum('course', ['meal', 'main', 'side']);
export const plannedMealStatusEnum = pgEnum('planned_meal_status', ['planned', 'cooked', 'skipped']);

// === Ingredient catalogue, shared by every context ===

/** One row per thing the user cooks with. Recipes and the shopping list point here. */
export const ingredients = pgTable('ingredients', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  // `nameKey(name)`, so the same name can't be added twice with another plural or capital.
  key: varchar('key', { length: 255 }).notNull(),
  // Other ways recipes write it, including the names of entries merged into this one.
  otherNames: json('other_names').$type<string[]>().default([]).notNull(),
  // One of AISLE_ORDER in `lib/shopping/aisles.ts`.
  aisle: varchar('aisle', { length: 50 }).notNull(),
  // Kept in the kitchen, so the shopping list asks before adding it.
  pantry: boolean('pantry').default(false).notNull(),
  // Bought in bulk and frozen, so the shopping list leaves it out until the user runs low. Never set together with `pantry`.
  freezer: boolean('freezer').default(false).notNull(),
  // What the packet says, for food whose brand matters, such as protein powder. Null uses the usual figures in `lib/ingredients/figures.ts`.
  label: json('label').$type<IngredientLabel>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [uniqueIndex('ingredients_user_key').on(table.userId, table.key)]);

// === Recipes context ===

export const recipes = pgTable('recipes', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  mealType: mealTypeEnum('meal_type').notNull(),
  // A meal is complete by itself, a main needs a side, and a side goes with a main.
  course: courseEnum('course').notNull().default('meal'),
  // A dessert, yoghurt bowl or other sweet dish, whatever meal it's for.
  sweet: boolean('sweet').default(false).notNull(),
  // How many the ingredients are for. Null when unknown, and then amounts can't be scaled.
  servings: integer('servings'),
  // Kcal and grams of protein in one portion. Null when unknown.
  calories: integer('calories'),
  protein: integer('protein'),
  ingredients: json('ingredients').$type<string[]>().notNull(),
  steps: text('steps').notNull(),
  tags: json('tags').$type<string[]>().default([]),
  imageUrl: varchar('image_url', { length: 500 }),
  // Where the recipe was imported from, such as a YouTube video.
  sourceUrl: varchar('source_url', { length: 500 }),
  createdBy: varchar('created_by', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/** Which catalogue entry each line of `recipes.ingredients` means. Rewritten whenever the lines are saved. */
export const recipeIngredients = pgTable('recipe_ingredients', {
  id: uuid('id').defaultRandom().primaryKey(),
  recipeId: uuid('recipe_id').references(() => recipes.id, { onDelete: 'cascade' }).notNull(),
  ingredientId: uuid('ingredient_id').references(() => ingredients.id, { onDelete: 'restrict' }).notNull(),
  // Index of the line. "Salt and pepper" is one line with two rows.
  line: integer('line').notNull(),
  // Null when the line doesn't give one.
  amount: doublePrecision('amount'),
  // "g", "ml" or a singular word such as "tin". Empty for a plain count.
  unit: varchar('unit', { length: 20 }).default('').notNull(),
  // The rest of the line, such as "for the sauce" or "sliced".
  note: text('note'),
}, (table) => [index('recipe_ingredients_recipe').on(table.recipeId), index('recipe_ingredients_ingredient').on(table.ingredientId)]);

export const recipeNotes = pgTable('recipe_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  recipeId: uuid('recipe_id').references(() => recipes.id, { onDelete: 'cascade' }).notNull(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  text: text('text').notNull(),
  imageUrl: varchar('image_url', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// === Meal Planning context ===

export const mealPlans = pgTable('meal_plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const plannedMeals = pgTable('planned_meals', {
  id: uuid('id').defaultRandom().primaryKey(),
  mealPlanId: uuid('meal_plan_id').references(() => mealPlans.id, { onDelete: 'cascade' }).notNull(),
  recipeId: uuid('recipe_id').references(() => recipes.id, { onDelete: 'restrict' }).notNull(),
  scheduledDate: date('scheduled_date').notNull(),
  mealType: mealTypeEnum('meal_type').notNull(),
  servings: integer('servings').notNull().default(2),
  // Ids from `lib/quick-sides.ts`, for sides that have no Recipe, such as chips.
  quickSides: json('quick_sides').$type<string[]>().default([]).notNull(),
  status: plannedMealStatusEnum('status').notNull().default('planned'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// === Shopping List context ===

export const shoppingLists = pgTable('shopping_lists', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  mealPlanId: uuid('meal_plan_id').references(() => mealPlans.id, { onDelete: 'set null' }),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const shoppingListItems = pgTable('shopping_list_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  shoppingListId: uuid('shopping_list_id').references(() => shoppingLists.id, { onDelete: 'cascade' }).notNull(),
  recipeId: uuid('recipe_id').references(() => recipes.id, { onDelete: 'set null' }),
  // Null for things that aren't in the catalogue, such as kitchen roll.
  ingredientId: uuid('ingredient_id').references(() => ingredients.id, { onDelete: 'set null' }),
  name: varchar('name', { length: 255 }).notNull(),
  quantity: varchar('quantity', { length: 100 }),
  checked: boolean('checked').default(false).notNull(),
  // True when the item came from a Meal Plan, false when the user typed it in.
  fromPlan: boolean('from_plan').default(false).notNull(),
  // True when a cupboard item, such as cumin, has run out and has to be bought.
  needed: boolean('needed').default(false).notNull(),
  // Names of the Built Meals this item is for. Empty when it came from a plan or was typed in.
  builtFor: json('built_for').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// === Claude connector ===

/** The key Claude sends to /mcp. One per user, and only its hash is stored. */
export const connectorKeys = pgTable('connector_keys', {
  userId: varchar('user_id', { length: 255 }).primaryKey(),
  keyHash: varchar('key_hash', { length: 64 }).notNull().unique(),
  // Null until Claude first uses this key.
  lastUsedAt: timestamp('last_used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
