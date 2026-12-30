ALTER TABLE "planned_meals" ADD COLUMN "quick_sides" json DEFAULT '[]'::json NOT NULL;--> statement-breakpoint
ALTER TABLE "recipes" ADD COLUMN "servings" integer;--> statement-breakpoint
ALTER TABLE "shopping_list_items" ADD COLUMN "needed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Descriptions already say how many most recipes serve. "Makes 15 tacos" isn't a number of people, so those stay unknown.
UPDATE "recipes" SET "servings" = substring("description" from '^[Ss]erves (\d{1,2})\M')::integer WHERE "description" ~ '^[Ss]erves [1-9]\d?\M' AND substring("description" from '^[Ss]erves (\d{1,2})\M')::integer <= 50;--> statement-breakpoint
UPDATE "recipes" SET "servings" = 1 WHERE "description" ~ '^[Mm]akes 1 tub\M';
