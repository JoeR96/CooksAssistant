CREATE TABLE "connector_keys" (
	"user_id" varchar(255) PRIMARY KEY NOT NULL,
	"key_hash" varchar(64) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "connector_keys_key_hash_unique" UNIQUE("key_hash")
);
--> statement-breakpoint
ALTER TABLE "recipes" ADD COLUMN "source_url" varchar(500);