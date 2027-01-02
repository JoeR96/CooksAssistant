# Glossary — CooksAssistant

Authoritative domain terms for this project. Use these names consistently across code, comments, plans, and PRs.

The codebase is organised around three bounded contexts: **Recipes** (the template library), **Meal Planning** (scheduling recipes onto dates), and **Shopping List** (a derived projection from a Meal Plan).

| Term | Definition |
|------|------------|
| Recipe | A meal description (template): ingredients (string array), steps, meal type, tags, optional image, and a `createdBy` user id. Lives in `recipes`. The aggregate root of the Recipes context. |
| Recipe Note | A user-authored annotation attached to a Recipe with optional photo, stored in `recipe_notes`. |
| Meal Type | Enum classifying a Recipe (or PlannedMeal slot) as `breakfast`, `lunch`, `dinner`, `snack`, or `other`. Shared across the Recipes and Meal Planning contexts. |
| Course | What part of a meal a Recipe makes: `meal` (complete by itself, the default), `main` (needs a side) or `side`. Separate from Meal Type. A main and the sides planned in the same day and slot go together; nothing else links them. |
| Sweet | A flag on a Recipe for desserts, yoghurt bowls and the like, separate from Meal Type. The recipe list filters by Breakfast, Lunch and dinner, and Sweet, worked out from a Recipe's own fields in `lib/recipe-groups.ts`. Those filters are not stored and mean nothing to the other contexts. |
| Meal Plan | A user-owned period of planning with start/end dates: a number of days counted from the day it is made, not a calendar week. The aggregate root of the Meal Planning context; stored in `meal_plans`. |
| Planned Meal | A scheduled instance of a Recipe within a Meal Plan: a date, meal-type slot, serving count, status, optional notes. Stored in `planned_meals`. Conceptually distinct from a Recipe — a Recipe is the template; a Planned Meal is the *act* of planning to cook it on a given day. |
| Planned Meal Status | The state of a Planned Meal: `planned` → `cooked` → `skipped`. Tracks user follow-through. |
| Servings | How many a Recipe's ingredients feed (`recipes.servings`, null when unknown), and how many a Planned Meal is for (`planned_meals.servings`). The shopping list scales amounts from the first to the second. A Recipe with no servings is bought whole. |
| Nutrition | Calories (kcal) and grams of protein in one portion of a Recipe (`recipes.calories`, `recipes.protein`, null when unknown). The plan adds them up per day for one person eating a portion of each meal, whatever the Planned Meal's Servings. Skipped meals don't count, and quick sides have no figures (`lib/nutrition.ts`). Figures a Recipe lacks are worked out from its Recipe Ingredients when shown, with carbs and fat, and never stored (`lib/recipe-nutrition.ts`). |
| Label | The packet's figures for 100g of the product the user buys (`ingredients.label`), only for food whose brand matters, such as protein powder. Every other Ingredient uses the typical figures in `lib/ingredients/figures.ts`. |
| Quick Side | A side with no Recipe, such as chips, kept as an id in a Planned Meal's `quickSides`. The choices are in `lib/quick-sides.ts` and their amounts in `lib/shopping/meal-builder.ts`. |
| Pantry Item | A catalogue Ingredient the user keeps in (`ingredients.pantry`), such as cumin. The shopping list asks about planned ones together, and one is only bought once the user marks it `needed`. A new entry starts with a guess from `lib/shopping/cupboard.ts`, which the user can change. |
| Freezer Item | A catalogue Ingredient the user buys in bulk and freezes (`ingredients.freezer`), such as chicken breast. Planned ones stay off what is to buy, with the amount to take out shown, until the user marks one `needed`. Never guessed, and never a Pantry Item too. |
| Shopping List | A user-owned aggregate of items the user needs to buy. Stored in `shopping_lists`; child items in `shopping_list_items`. May reference a Meal Plan (via `mealPlanId`) when it was generated from one, or be ad-hoc (`mealPlanId = null`). |
| Shopping List Item | A single line on a Shopping List — name, optional quantity, checked flag, `fromPlan` (generated, or typed in by the user), optional `recipeId` (the Recipe whose ingredient produced this line, when generated). |
| Built Meal | A quick meal put together on the shopping list from a protein, a base and optional extras, any of which can be skipped. Only its ingredients are saved, as Shopping List Items whose `builtFor` holds its name. It is not a Recipe and is not on a Meal Plan. The choices live in `lib/shopping/meal-builder.ts`. |
| Ingredient | One thing the user cooks with, stored once in their catalogue (`ingredients`) with its other names, aisle, and pantry or freezer mark. "2 tomatos, diced" and "1 Tomato" are both Tomatoes. Shared by all contexts, which refer to it by id. Two entries can be joined by giving one the other's name. |
| Recipe Ingredient | The link from one line of a Recipe to an Ingredient, with the amount, unit and a note such as "for the sauce" (`recipe_ingredients`). The line itself stays in `recipes.ingredients` as written. |
