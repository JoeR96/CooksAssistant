ALTER TABLE "shopping_list_items" ADD COLUMN "from_plan" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Until now every item on a list made from a Meal Plan was generated from it.
UPDATE "shopping_list_items" SET "from_plan" = true WHERE "shopping_list_id" IN (SELECT "id" FROM "shopping_lists" WHERE "meal_plan_id" IS NOT NULL);
