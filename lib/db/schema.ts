import { pgTable, uuid, varchar, text, json, timestamp, boolean, pgEnum, integer, date } from "drizzle-orm/pg-core";

// Enums
export const mealTypeEnum = pgEnum('meal_type', ['breakfast', 'lunch', 'dinner', 'snack', 'other']);
export const courseEnum = pgEnum('course', ['meal', 'main', 'side']);
export const plannedMealStatusEnum = pgEnum('planned_meal_status', ['planned', 'cooked', 'skipped']);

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
