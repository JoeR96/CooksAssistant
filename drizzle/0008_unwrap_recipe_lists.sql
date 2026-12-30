-- Some older recipes hold their lists as text inside JSON ("[\"beef\"]" rather than ["beef"]). The app reads both,
-- but searching inside a list fails on the text, and one such recipe was enough to break every search.
UPDATE "recipes" SET "tags" = ("tags" #>> '{}')::json WHERE json_typeof("tags") = 'string';--> statement-breakpoint
UPDATE "recipes" SET "ingredients" = ("ingredients" #>> '{}')::json WHERE json_typeof("ingredients") = 'string';
