#!/usr/bin/env bash
# Deploy step on the VPS: when the built app image holds migrations the database has not run yet, dump the
# database, then apply only those new migrations (scripts/migrate.mjs --new-only, rules in migration-plan.mjs).
# A changed, missing, out-of-order or data-removing migration stops the deploy for a manual, reviewed run.
# Run after "compose build app" and before "compose up app"; the running app is not touched here.
set -euo pipefail

: "${TPQ_COMPOSE_PROJECT:?Set the explicit Compose project name}"
: "${TPQ_ENV_FILE:?Set the VPS environment file path}"
: "${TPQ_COMPOSE_FILE:?Set the Compose file path}"
: "${TPQ_BACKUP_DIR:?Set the directory for pre-migration dumps}"
[[ "$TPQ_COMPOSE_PROJECT" =~ ^[a-z0-9][a-z0-9_-]*$ ]] || { echo 'Invalid Compose project name.' >&2; exit 1; }
[[ -r "$TPQ_ENV_FILE" && -r "$TPQ_COMPOSE_FILE" ]] || { echo 'Environment or Compose file is not readable.' >&2; exit 1; }
command -v docker >/dev/null

compose=(docker compose --project-name "$TPQ_COMPOSE_PROJECT" --env-file "$TPQ_ENV_FILE" -f "$TPQ_COMPOSE_FILE")
migrate=("${compose[@]}" run --rm --no-deps -T --entrypoint node app scripts/migrate.mjs --target db:5432/tpq --new-only)
database="$("${compose[@]}" exec -T db psql -U tpq -d tpq -At -c 'select current_database()' </dev/null)"
[[ "$database" == 'tpq' ]] || { echo 'Unexpected database target.' >&2; exit 1; }

if ! plan="$("${migrate[@]}" --dry-run </dev/null)"; then
  echo 'Migrasi tidak dapat diterapkan otomatis; tinjau, backup dan jalankan migrasi manual sebelum deploy.' >&2
  exit 1
fi
printf '%s\n' "$plan"
grep -q '^Belum diterapkan: ' <<<"$plan" || exit 0

# Unencrypted dump readable only by the deploy user; old dumps are never removed here.
umask 077
mkdir -p "$TPQ_BACKUP_DIR"
dump="$TPQ_BACKUP_DIR/tpq-sebelum-migrasi-$(date -u +%Y%m%dT%H%M%SZ).dump"
"${compose[@]}" exec -T db pg_dump -U tpq -d tpq --format=custom --no-owner --no-privileges </dev/null >"$dump"
tables="$("${compose[@]}" exec -T db pg_restore --list <"$dump" | grep -c 'TABLE DATA' || true)"
[[ -s "$dump" && "$tables" -gt 0 ]] || { echo "Backup $dump tidak valid; migrasi dibatalkan." >&2; exit 1; }
echo "Backup sebelum migrasi: $dump ($tables tabel)"

"${migrate[@]}" </dev/null
