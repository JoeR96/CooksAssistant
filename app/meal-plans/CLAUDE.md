# Meal Planning context

The bounded context that schedules Recipes onto specific dates. Owns `meal_plans` (aggregate root) and `planned_meals` (entity inside the aggregate).

## Aggregate model

A **Meal Plan** is a period (some number of days from the day it was made, such as 5) with start/end dates. It contains zero or more **Planned Meals**, each pointing at a Recipe with a date, a meal-type slot, a serving count, and a status (`planned` → `cooked` → `skipped`).

Mutations to `planned_meals` always verify ownership by joining through `meal_plans.user_id`. The Planned Meal is never accessed standalone — it lives inside the Meal Plan aggregate.

## Pages

- `app/meal-plans/page.tsx` — the planner. It asks how many days to plan, counting from today, then shows every slot of those days. All slots are optional. Meals after the plan's end show under Later.
- `app/meal-plans/[id]/page.tsx` — redirects to the planner

## API

- `GET /api/meal-plans/current` — the days left in the plan that includes today, and their meals
- `PUT /api/meal-plans/current` — `{ days }`. Starts a plan of that many days from today, or changes where the current one ends. Meals on those days in other plans move into it, and none are removed.
- `POST /api/meal-plans/meals` — plan a Recipe in one or more slots (`{ recipeId, slots: [{ day, mealType }], servings?, quickSides?, sideRecipeIds? }`), extending the current plan if needed. This is what the screens use.
- `GET /api/meal-plans` — list user's plans
- `POST /api/meal-plans` — create a plan (`{ name, startDate, endDate }`)
- `GET /api/meal-plans/[id]` — plan with planned meals (joined to recipe summaries)
- `PATCH /api/meal-plans/[id]` — update plan name/dates
- `DELETE /api/meal-plans/[id]` — cascade-deletes planned meals
- `POST /api/meal-plans/[id]/meals` — add a planned meal
- `PATCH /api/meal-plans/[id]/meals/[mealId]` — update status / servings / quickSides / notes / scheduledDate / mealType
- `DELETE /api/meal-plans/[id]/meals/[mealId]`

## Conventions

- A side is an ordinary Planned Meal. It goes with the main in the same day and slot, so there is no link to keep up to date. Its Recipe's `course` says it is a side.
- The screens' route and Claude's connector both add and remove meals through `lib/services/meal-planning.ts`, which keeps the shopping list in step. Anything else that changes a Planned Meal calls `syncShoppingListAfterPlanChange`.
- Dates are plain `YYYY-MM-DD` days. Use `lib/dates.ts`, never `new Date(day)` in local time. "Today" is London time.
- `recipeId` on `planned_meals` uses `onDelete: 'restrict'` — a Recipe referenced by any Planned Meal cannot be deleted. Surface the constraint to the user; don't silently swallow it.
- `servings` scales the shopping list's amounts. See Servings in the glossary.
- `quickSides` holds ids from `lib/quick-sides.ts` for sides without a Recipe, such as chips.
- Ownership lives on `meal_plans.user_id`. `planned_meals` has no `user_id` of its own — never query it without joining through the parent plan.
- The `MealPlanWithMeals` type returns Recipe summaries (`id`, `title`, `imageUrl`, `ingredients`) — that's enough for the planning UI and the shopping-list generator. Don't expand it without a clear need.
