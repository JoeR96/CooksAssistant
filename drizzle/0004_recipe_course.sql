CREATE TYPE "public"."course" AS ENUM('meal', 'main', 'side');--> statement-breakpoint
ALTER TABLE "recipes" ADD COLUMN "course" "course" DEFAULT 'meal' NOT NULL;