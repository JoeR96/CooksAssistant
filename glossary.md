# Glossary — CooksAssistant

Authoritative domain terms for this project. Use these names consistently across code, comments, plans, and PRs.

The codebase is organised around three bounded contexts: **Recipes** (the template library), **Meal Planning** (scheduling recipes onto dates), and **Shopping List** (a derived projection from a Meal Plan).

| Term | Definition |
|------|------------|
| Recipe | A meal description (template): ingredients (string array), steps, meal type, tags, optional image, and a `createdBy` user id. Lives in `recipes`. The aggregate root of the Recipes context. |
| Recipe Note | A user-authored annotation attached to a Recipe with optional photo, stored in `recipe_notes`. |
| Meal Type | Enum classifying a Recipe (or PlannedMeal slot) as `breakfast`, `lunch`, `dinner`, `snack`, or `other`. Shared across the Recipes and Meal Planning contexts. |
| Course | What part of a meal a Recipe makes: `meal` (complete by itself, the default), `main` (needs a side) or `side`. Separate from Meal Type. A main and the sides planned in the same day and slot go together; nothing else links them. |
| Meal Plan | A user-owned period of planning (e.g. "Week of May 6") with start/end dates. The aggregate root of the Meal Planning context; stored in `meal_plans`. |
| Planned Meal | A scheduled instance of a Recipe within a Meal Plan: a date, meal-type slot, serving count, status, optional notes. Stored in `planned_meals`. Conceptually distinct from a Recipe — a Recipe is the template; a Planned Meal is the *act* of planning to cook it on a given day. |
| Planned Meal Status | The state of a Planned Meal: `planned` → `cooked` → `skipped`. Tracks user follow-through. |
| Servings | The serving count chosen on a Planned Meal. Future quantity scaling will use this; today the field is captured but not yet applied (see Quantity Scaling Limitation). |
| Shopping List | A user-owned aggregate of items the user needs to buy. Stored in `shopping_lists`; child items in `shopping_list_items`. May reference a Meal Plan (via `mealPlanId`) when it was generated from one, or be ad-hoc (`mealPlanId = null`). |
| Shopping List Item | A single line on a Shopping List — name, optional quantity, checked flag, `fromPlan` (generated, or typed in by the user), optional `recipeId` (the Recipe whose ingredient produced this line, when generated). |
| Built Meal | A quick meal put together on the shopping list from a protein, a base and optional extras, any of which can be skipped. Only its ingredients are saved, as Shopping List Items whose `builtFor` holds its name. It is not a Recipe and is not on a Meal Plan. The choices live in `lib/shopping/meal-builder.ts`. |
| Ingredient | The one thing a line of text means, however it is written: "2 tomatos, diced" and "1 Tomato" are both Tomatoes. Names and other names are listed in `lib/ingredients/catalogue.ts`, shared by all contexts. Not stored in a table. An ingredient that isn't listed matches on its own words. |
| Quantity Scaling Limitation | Recipes store `ingredients` as free-form strings ("1 cup quinoa") and don't record how many they serve, so the shopping list adds up amounts as written and cannot scale them by serving count. |
