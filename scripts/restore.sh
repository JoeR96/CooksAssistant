#!/usr/bin/env bash
# Replace the live database with a backup and put its photos back. Photo files added since are left on disk, unused.
#   scripts/restore.sh            lists the backups
#   scripts/restore.sh <name>     restores one, such as 20261229-030000
# Uses the Docker context "scaleslayer". On the server itself, set COOKS_CONTEXT=default.
set -euo pipefail
d() { MSYS_NO_PATHCONV=1 docker --context "${COOKS_CONTEXT:-scaleslayer}" "$@"; }
# Dokploy picks the project name, so find the containers by the volumes they use.
find_one() { d ps -aq --filter "volume=cooks-assistant_$1" --filter "label=com.docker.compose.service=$2" --filter label=com.docker.compose.oneoff=False; }
BACKUP=$(find_one backups backup)
WEB=$(find_one uploads web)
[[ $BACKUP =~ ^[0-9a-f]+$ && $WEB =~ ^[0-9a-f]+$ ]] || { echo "Expected one backup and one web container."; exit 1; }

if [ $# -eq 0 ]; then d exec "$BACKUP" ls -lh /backups; exit; fi
[[ $1 =~ ^[0-9]{8}-[0-9]{6}$ ]] || { echo "Give a backup name such as 20261229-030000."; exit 1; }
d exec "$BACKUP" sh -c "test -s /backups/$1.dump && test -s /backups/$1.uploads.tar" || { echo "Backup $1 is missing or has no photos."; exit 1; }
d stop "$WEB" >/dev/null
trap 'd start "$WEB" >/dev/null' EXIT
d exec "$BACKUP" pg_restore --clean --if-exists --single-transaction -d cooks_assistant "/backups/$1.dump"
d run --rm -v cooks-assistant_backups:/backups:ro -v cooks-assistant_uploads:/restore postgres:16-alpine tar -xf "/backups/$1.uploads.tar" -C /restore
echo "Restored $1."
