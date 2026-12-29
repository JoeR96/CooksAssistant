#!/usr/bin/env bash
# Replace the live database with a backup and put its photos back. Photo files added since are left on disk, unused.
#   scripts/restore.sh            lists the backups
#   scripts/restore.sh <name>     restores one, such as 20261229-030000
set -euo pipefail
cd "$(dirname "$0")/.."
export COOKS_TAG=${COOKS_TAG:-unused}
PROJECT=${COOKS_PROJECT:-cooks-assistant}
compose() { MSYS_NO_PATHCONV=1 docker --context "${COOKS_CONTEXT:-scaleslayer}" compose -p "$PROJECT" -f deploy/docker-compose.yml --env-file "${COOKS_ENV:-deploy/.env}" "$@"; }

if [ $# -eq 0 ]; then compose exec -T backup ls -lh /backups; exit; fi
[[ $1 =~ ^[0-9]{8}-[0-9]{6}$ ]] || { echo "Give a backup name such as 20261229-030000."; exit 1; }
compose exec -T backup sh -c "test -s /backups/$1.dump && test -s /backups/$1.uploads.tar" || { echo "Backup $1 is missing or has no photos."; exit 1; }
compose stop web
trap 'compose start web' EXIT
compose run --rm -T --no-deps --entrypoint sh -v "${PROJECT}_uploads:/restore" backup -c "
  set -e
  pg_restore --clean --if-exists --single-transaction -d cooks_assistant /backups/$1.dump
  tar -xf /backups/$1.uploads.tar -C /restore"
echo "Restored $1."
