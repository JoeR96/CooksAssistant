# CooksAssistant

A personal recipe management and meal-planning app.

## What it does

- **Recipes** — your library of dish templates (ingredients, steps, tags, photos).
- **Meal Plans** — schedule Recipes onto specific days and meal slots, with serving counts.
- **Shopping List** — auto-generated from a Meal Plan; aggregates the ingredients you need to buy.

## Tech

Next.js 16 (App Router) + React 19 + TypeScript + Drizzle ORM + PostgreSQL + Clerk auth.

## Local setup

1. `cp .env.example .env.local` and fill in `CLERK_*` keys from your Clerk dev dashboard ([dashboard.clerk.com](https://dashboard.clerk.com))
2. `docker compose up -d` — starts Postgres on `localhost:3141`
3. `npm install`
4. `npm run db:push` — creates tables in the local DB
5. `npm run dev` — opens on http://localhost:3000

The database starts empty — no seed data. Create recipes through the UI after signing in.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Next dev server |
| `npm run build` / `npm run start` | Production build & serve |
| `npm run lint` | ESLint |
| `npm run db:push` | Sync schema to DB (fast dev loop, no migration files) |
| `npm run db:generate` | Generate a versioned migration from schema changes |
| `npm run db:migrate` | Apply versioned migrations |
| `npm run db:studio` | Drizzle Studio GUI |

## Bounded contexts

See `glossary.md` for terms. The codebase is organised around three contexts that stay decoupled:

- **`app/recipes/`** + `lib/db/queries.ts:recipeQueries` — the template library
- **`app/meal-plans/`** + `lib/db/queries.ts:mealPlanQueries` — schedule recipes onto dates
- **`app/shopping-list/`** + `lib/services/shopping-list-generator.ts` — derived from a Meal Plan

## Recipes from YouTube

Claude can add recipes through a connector at `/mcp`. Each user sets it up once at `/connect`. Then they send Claude a video link, and Claude reads the video, matches its ingredients to the user's catalogue, writes the recipe and saves it.

The server only gets the title and description, because YouTube blocks it from reading transcripts. The method is often only spoken, so Claude reads the transcript itself if it has a browser, or asks the user to paste it. Claude can't watch the footage, so a video with neither a written recipe nor a transcript can't be imported.

## Planning meals with Claude

The same connector lets Claude read the meal plan, add saved recipes to it and take meals off. It can plan from today to 13 days ahead, and the shopping list follows. Recipes can hold calories and protein for one portion, and the plan adds them up for each day.

## Recipes in MacroFactor

MacroFactor can import a recipe from its link (Create recipe, then Import from Link). Importers don't run JavaScript or sign in, so `middleware.ts` gives anything that isn't a browser a plain page at the recipe's normal address, with schema.org markup for the ingredients, servings, method and macros (`lib/recipe-page.ts`). Counted ingredients are given in grams there, such as "227g sirloin steak".

## Hosting

The app runs on the VPS at `cooks-assistant.enjoeneer.dev`. Dokploy runs `deploy/docker-compose.yml`: the app, its own Postgres and a nightly backup.

**To deploy, merge to `main`.** GitHub Actions builds and tests the image, pushes it to GitHub's registry, tells Dokploy to deploy it, and then waits until the site reports the new commit. If the site doesn't, the run fails.

**To go back,** set `COOKS_TAG=<older commit's full hash>` under Environment in Dokploy and press Deploy. Remove it to follow `main` again. This doesn't undo database changes.

**First time**

1. On the server: `for v in db uploads backups; do docker volume create cooks-assistant_$v; done`
2. In Dokploy, create a Compose service. Provider: Git, `https://github.com/JoeR96/CooksAssistant.git`, branch `main`, compose path `./deploy/docker-compose.yml`. Don't pick the GitHub provider, because it would deploy on every push, before the image is built.
3. Paste the values from `deploy/.env.example` under Environment. Add no domain, because the compose file already has it.
4. Copy the webhook URL from the Deployments tab into a GitHub Actions secret named `DOKPLOY_WEBHOOK`.

**Database changes** are applied when the app starts. After editing `lib/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

**Backups** run at 03:30 UTC into a Docker volume on the same server, so they don't protect against losing the server. `scripts/restore.sh` lists them, and `scripts/restore.sh <name>` restores one. It needs a Docker context for the server.
