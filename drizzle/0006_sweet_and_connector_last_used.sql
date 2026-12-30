ALTER TABLE "connector_keys" ADD COLUMN "last_used_at" timestamp;--> statement-breakpoint
ALTER TABLE "recipes" ADD COLUMN "sweet" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Every snack saved so far is a dessert or a yoghurt bowl.
UPDATE "recipes" SET "sweet" = true WHERE "meal_type" = 'snack' OR "title" ILIKE '%skyr%';
