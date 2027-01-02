# Recipes context

The template library. CRUD over the `recipes` table plus per-recipe notes. Recipes are the only context where guests (unauthenticated users) can read.

## Pages

- `app/recipes/page.tsx` — list, filtered, searched and sorted in the browser (`lib/recipe-groups.ts` holds the filters)
- `app/recipes/[id]/page.tsx` — detail view with Recipe Notes
- `app/recipes/[id]/cook/page.tsx` — cooking view, one step at a time. `lib/cooking.ts` finds each step's timer and ingredients from the text. The last step marks the nearest planned meal as cooked.
- `app/recipes/[id]/plain/route.ts` — the same recipe without JavaScript, which `middleware.ts` serves at the recipe's own address to importers such as MacroFactor
- `app/recipes/new/page.tsx` — opens the add form (auth required). Adding and editing both use `components/recipe-form-modal.tsx`, which splits pasted text into lines.

## Data

- **`recipes`** — `title`, `description`, `mealType` (enum), `course` (enum: meal, main or side), `sweet` (boolean), `servings` (how many it feeds, null if unknown), `calories` and `protein` (for one portion, null if unknown), `ingredients` (json string array), `steps` (text), `tags` (json string array), `imageUrl`, `sourceUrl` (the video it was imported from), `createdBy`, timestamps.
- **`recipe_notes`** — `text`, `imageUrl`, FK `recipeId`, `userId`, timestamps.
- See `lib/db/schema.ts` for column definitions.

## API

- `GET /api/recipes` — public list (`?mealType=`, `?course=` and `?search=` combine; search covers title, description, tags and ingredients)
- `POST /api/recipes` — create (auth required)
- `GET /api/recipes/[id]` — public detail
- `PATCH/DELETE /api/recipes/[id]` — owner-only
- `GET/POST /api/recipes/[id]/notes`
- `PATCH/DELETE /api/notes/[id]`

## Conventions

- `ingredients` is a free-form string array (`["1 cup quinoa", "2 tomatoes, diced"]`). `recipeQueries.create` and `update` correct misspelt ingredients and link each line to the catalogue in `recipe_ingredients`. Always save through them. A line that hasn't changed keeps its link. The recipe page shows each ingredient once (`lib/recipe-ingredients.ts`); the form and the cooking view use the lines as written. The shopping list scales amounts by `servings`.
- `mealType` is required and shared with the Meal Planning context's `planned_meals.meal_type`.
- A recipe's `createdBy` is the Clerk user id. `recipeQueries.update` and `delete` always check ownership.
- Public reads expose all recipes via `getAllPublic` and `find` without a `userId`. Don't add filtering by user-private state to those — they're meant to surface the community's recipes.
- Recipes are referenced by `planned_meals.recipe_id` with `onDelete: 'restrict'`. Deleting a recipe that's been planned returns 409 with a message the delete button shows.
