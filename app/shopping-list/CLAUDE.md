# Shopping List context

The bounded context that holds the user's current shopping list. Owns `shopping_lists` (aggregate root) and `shopping_list_items` (children).

## How it's populated

A Shopping List is **derived from a Meal Plan**, not built ingredient-by-ingredient. The flow:

1. Any change to a Planned Meal calls `syncShoppingListAfterPlanChange` in `lib/services/shopping-list-generator.ts`. So does editing a Recipe, through `refreshCurrentShoppingList`.
2. The generator adds up the Recipe Ingredients of meals still `planned` (cooked and skipped meals need nothing), giving each catalogue Ingredient one item.
3. `syncPlannedItems` adds and removes only what differs, so ticks survive, unless more is now needed than was bought. Items the user typed in (`from_plan = false`) are never touched.
4. Starting a plan, or changing its days, points the list at it (`PUT /api/meal-plans/current`). Moving to a new plan clears old planned items and anything ticked. Only meals from today to the plan's end count.

A user has one current Shopping List at a time (the most recently updated). The `getCurrent` query returns it; ad-hoc item additions create one on demand if none exists.

## Built Meals

"Build a meal" adds ingredients without a Recipe or a Meal Plan. The choices and their per-serving amounts are in `lib/shopping/meal-builder.ts`. `addBuiltMeal` adds to the quantity of an unticked item for the same ingredient instead of repeating it. The items have `from_plan = false`, so plan changes leave them alone, and `built_for` names the meals they are for.

## One line per ingredient

Planned items, Built Meals and typed items keep their own rows, because each is updated separately. `shoppingLines` in `lib/shopping/lines.ts` joins the rows for one ingredient into one line, with bought and still-to-buy kept apart. Always compare items with `itemKey`, never by name. Typed text is matched to the catalogue too, and things that aren't food, such as kitchen roll, have no `ingredient_id`.

## Pages

- `app/shopping-list/page.tsx` — current list grouped by aisle. The aisle comes from the catalogue, which starts with a guess from `lib/shopping/aisles.ts`.
- Pantry items that come only from the plan sit in one "Already in your pantry" panel. Adding one marks it `needed` and moves it to the list, and the cross on its row moves it back. Freezer items (bought in bulk) do the same in an "Already in your freezer" panel, with the amount to take out. A tick only ever means "got it", whether bought or found at home, and ticked lines move to "Got it". `isToBuy` decides what is left.
- The share button sends what is still to buy as plain text, one item per line and in aisle order (`lib/shopping/export.ts`), so Notes on iPhone can turn it into a checklist.

## API

- `GET /api/shopping-list` — current list with items (or empty)
- `POST /api/shopping-list/generate` — `{ mealPlanId }`. Points the current list at this Meal Plan.
- `POST /api/shopping-list/items` — add an ad-hoc item (`{ name }`, or `{ ingredientId }` from the catalogue)
- `POST /api/shopping-list/meals` — add a Built Meal (`{ meal, items: [{ name, quantity }] }`), returns the list's items
- `PATCH /api/shopping-list/items/[itemId]` — toggle `checked` or `needed`, edit `quantity`
- `DELETE /api/shopping-list/items/[itemId]`

## Conventions

- Ownership lives on `shopping_lists.user_id`. `shopping_list_items` has no `user_id` of its own — every item-mutating query joins through the parent list. **Don't add a `userId` column to items.** That was the previous (broken) design and is what this rewrite fixed.
- `recipeId` on items is a *trace*, not a constraint. It's set when generation can attribute an ingredient to exactly one recipe, and `onDelete: 'set null'` so deleting a recipe doesn't cascade-destroy the user's grocery list.
- A list with `mealPlanId = null` is ad-hoc. A list with `mealPlanId` set was generated from that plan; we update that list in place rather than creating a new one.
- Amounts are scaled by servings in `lib/services/shopping-list-generator.ts`: the Planned Meal's servings over the Recipe's. A Recipe without servings is bought whole. Water is left out.
