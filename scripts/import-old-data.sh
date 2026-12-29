#!/usr/bin/env bash
# Copy recipes and notes from the old Vercel database into the new one. After the first deploy,
# set OLD_DATABASE_URL in deploy/.env, then run scripts/import-old-data.sh
# The old database is only read. Everything in it, brisket sessions included, is also saved to artifacts/old-database.dump.
# Rows that are already in the new database are left alone, so running it again is safe.
set -euo pipefail
cd "$(dirname "$0")/.."
OLD_DATABASE_URL=${OLD_DATABASE_URL:-$(sed -n 's/^OLD_DATABASE_URL=//p' "${COOKS_ENV:-deploy/.env}" | tr -d "\r\"'")}
: "${OLD_DATABASE_URL:?Set it to the DATABASE_URL from the Vercel project}"
export OLD_DATABASE_URL COOKS_TAG=${COOKS_TAG:-unused}
CONTEXT=${COOKS_CONTEXT:-scaleslayer}
compose() { MSYS_NO_PATHCONV=1 docker --context "$CONTEXT" compose -f deploy/docker-compose.yml --env-file "${COOKS_ENV:-deploy/.env}" "$@"; }

mkdir -p artifacts
# pg_dump must be at least as new as the server it reads.
docker --context "$CONTEXT" run --rm ${COOKS_DUMP_NETWORK:+--network "$COOKS_DUMP_NETWORK"} -e OLD_DATABASE_URL postgres:18-alpine \
  sh -c 'pg_dump -Fc "$OLD_DATABASE_URL"' > artifacts/old-database.dump.part
mv artifacts/old-database.dump.part artifacts/old-database.dump

compose exec -T -e OLD_DATABASE_URL backup sh -s <<'SH'
set -eu
rm -rf /tmp/import; mkdir /tmp/import; cd /tmp/import
trap 'rm -rf /tmp/import' EXIT
recipes='id,title,description,meal_type,ingredients,steps,tags,image_url,created_by,created_at,updated_at'
notes='id,recipe_id,user_id,text,image_url,created_at'
psql -qX -v ON_ERROR_STOP=1 "$OLD_DATABASE_URL" \
  -c "\\copy (select $recipes from recipes) to 'recipes.csv' csv" \
  -c "\\copy (select $notes from recipe_notes) to 'notes.csv' csv"
psql -qX -v ON_ERROR_STOP=1 --single-transaction \
  -c "create temp table r (like recipes)" -c "\\copy r ($recipes) from 'recipes.csv' csv" \
  -c "create temp table n (like recipe_notes)" -c "\\copy n ($notes) from 'notes.csv' csv" \
  -c "insert into recipes ($recipes) select $recipes from r on conflict (id) do nothing" \
  -c "insert into recipe_notes ($notes) select $notes from n on conflict (id) do nothing"
psql -qXAt -c "select 'The new database has ' || (select count(*) from recipes) || ' recipes and ' || (select count(*) from recipe_notes) || ' notes.'"
SH
