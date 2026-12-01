#!/usr/bin/env bash
set -euo pipefail

: "${TPQ_COMPOSE_PROJECT:?Set the explicit Compose project name}"
: "${TPQ_ENV_FILE:?Set the VPS environment file path}"
: "${RESTIC_REPOSITORY:?Set an initialized, separate backup repository}"
: "${RESTIC_PASSWORD_FILE:?Set the path to the protected restic password file}"
[[ "$TPQ_COMPOSE_PROJECT" =~ ^[a-z0-9][a-z0-9_-]*$ ]] || { echo 'Invalid Compose project name.' >&2; exit 1; }
[[ -r "$TPQ_ENV_FILE" && -r "$RESTIC_PASSWORD_FILE" ]] || { echo 'Environment or restic password file is not readable.' >&2; exit 1; }
command -v docker >/dev/null
command -v restic >/dev/null

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
compose_file="${TPQ_COMPOSE_FILE:-$root/compose.vps.yaml}"
[[ -r "$compose_file" ]] || { echo 'Compose file is not readable.' >&2; exit 1; }
compose=(docker compose --project-name "$TPQ_COMPOSE_PROJECT" --env-file "$TPQ_ENV_FILE" -f "$compose_file")
database="$("${compose[@]}" exec -T db psql -U tpq -d tpq -At -c 'select current_database()')"
[[ "$database" == 'tpq' ]] || { echo 'Unexpected database target.' >&2; exit 1; }
restic snapshots --json >/dev/null
run_tag="rji-run-$(date -u +%Y%m%dT%H%M%SZ)-$$-${RANDOM}"
project_tag="rji-${TPQ_COMPOSE_PROJECT}"

# A failed dump can leave a partial snapshot, which remains explicitly unverified.
if ! "${compose[@]}" exec -T db pg_dump -U tpq -d tpq --format=custom --no-owner --no-privileges | \
  restic backup --stdin --stdin-filename tpq.dump --tag "$project_tag" --tag "$run_tag" --tag rji-unverified; then
  echo 'Backup failed; any partial snapshot remains unverified and must not be used.' >&2
  exit 1
fi
restic tag --tag "$run_tag" --remove rji-unverified --add rji-complete
echo 'Encrypted backup stream completed. Run the isolated restore test before relying on it.'
