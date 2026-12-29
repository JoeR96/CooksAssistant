-- Moves a database created by the November 2025 version of the app to the
-- current schema (Meal Plans + Shopping Lists).
--
-- Nothing is dropped. Recipes and notes are untouched, the old brisket and
-- category tables stay where they are, and the old flat shopping list is kept
-- as legacy_shopping_list_items. Safe to run more than once.
--
-- Do NOT use `npm run db:push` for this: it would drop the old tables.

BEGIN;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'planned_meal_status' AND typnamespace = 'public'::regnamespace) THEN
    CREATE TYPE public.planned_meal_status AS ENUM ('planned', 'cooked', 'skipped');
  END IF;

  -- The old table has no shopping_list_id column.
  IF to_regclass('public.shopping_list_items') IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'shopping_list_items' AND column_name = 'shopping_list_id'
  ) THEN
    ALTER TABLE public.shopping_list_items RENAME TO legacy_shopping_list_items;
    ALTER INDEX public.shopping_list_items_pkey RENAME TO legacy_shopping_list_items_pkey;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id varchar(255) NOT NULL,
  name varchar(255) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL,
  updated_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.planned_meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  meal_plan_id uuid NOT NULL CONSTRAINT planned_meals_meal_plan_id_meal_plans_id_fk REFERENCES public.meal_plans(id) ON DELETE CASCADE,
  recipe_id uuid NOT NULL CONSTRAINT planned_meals_recipe_id_recipes_id_fk REFERENCES public.recipes(id) ON DELETE RESTRICT,
  scheduled_date date NOT NULL,
  meal_type public.meal_type NOT NULL,
  servings integer DEFAULT 2 NOT NULL,
  status public.planned_meal_status DEFAULT 'planned' NOT NULL,
  notes text,
  created_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.shopping_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id varchar(255) NOT NULL,
  meal_plan_id uuid CONSTRAINT shopping_lists_meal_plan_id_meal_plans_id_fk REFERENCES public.meal_plans(id) ON DELETE SET NULL,
  name varchar(255) NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL,
  updated_at timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.shopping_list_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  shopping_list_id uuid NOT NULL CONSTRAINT shopping_list_items_shopping_list_id_shopping_lists_id_fk REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
  recipe_id uuid CONSTRAINT shopping_list_items_recipe_id_recipes_id_fk REFERENCES public.recipes(id) ON DELETE SET NULL,
  name varchar(255) NOT NULL,
  quantity varchar(100),
  checked boolean DEFAULT false NOT NULL,
  created_at timestamp DEFAULT now() NOT NULL
);

COMMIT;
