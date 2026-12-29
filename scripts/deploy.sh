#!/usr/bin/env bash
# Put a commit that passed CI on the server: scripts/deploy.sh [commit]. Uses the last pushed commit if none is given.
# The image travels as a file, so the server needs no registry login. To roll back, deploy an older commit.
set -euo pipefail
cd "$(dirname "$0")/.."
SERVER=${COOKS_SERVER:-jrdev@167.235.79.103}
CONTEXT=${COOKS_CONTEXT:-scaleslayer}
git fetch -q origin main
SHA=$(git rev-parse "${1:-origin/main}")
IMAGE=ghcr.io/joer96/cooksassistant:$SHA

if ! docker --context "$CONTEXT" image inspect "$IMAGE" >/dev/null 2>&1; then
  RUN=$(gh run list -w ci -b main -c "$SHA" -s success -L 1 --json databaseId --jq '.[0].databaseId')
  [ -n "$RUN" ] || { echo "CI has not passed for $SHA."; exit 1; }
  FOLDER=artifacts/image-$SHA
  [ -f "$FOLDER/image.tar.gz" ] || gh run download "$RUN" -n image -D "$FOLDER"
  ssh -o BatchMode=yes "$SERVER" "gunzip | docker load" < "$FOLDER/image.tar.gz"
fi
COOKS_TAG=$SHA docker --context "$CONTEXT" compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --wait
curl -fsS --retry 10 --retry-delay 3 --retry-all-errors https://cooks-assistant.enjoeneer.dev/api/health; echo
