ALTER TABLE "recipes" ADD COLUMN "calories" integer;--> statement-breakpoint
ALTER TABLE "recipes" ADD COLUMN "protein" integer;--> statement-breakpoint
-- Descriptions of imported recipes already give the source's figures: "About 484 kcal and 49g protein a bowl".
UPDATE "recipes" SET "calories" = substring("description" from 'About (\d{2,4}) kcal and')::integer, "protein" = round(substring("description" from 'About \d{2,4} kcal and (\d{1,3}(?:\.\d+)?)g protein')::numeric)::integer WHERE "description" ~ 'About \d{2,4} kcal and \d{1,3}(\.\d+)?g protein';
