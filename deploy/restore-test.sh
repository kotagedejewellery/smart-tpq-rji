#!/usr/bin/env bash
set -euo pipefail

: "${TPQ_COMPOSE_PROJECT:?Set the Compose project name used for the backup}"
: "${RESTIC_REPOSITORY:?Set the backup repository}"
: "${RESTIC_PASSWORD_FILE:?Set the path to the protected restic password file}"
[[ "$TPQ_COMPOSE_PROJECT" =~ ^[a-z0-9][a-z0-9_-]*$ ]] || { echo 'Invalid Compose project name.' >&2; exit 1; }
[[ -r "$RESTIC_PASSWORD_FILE" ]] || { echo 'Restic password file is not readable.' >&2; exit 1; }
command -v docker >/dev/null
command -v restic >/dev/null
command -v sha256sum >/dev/null
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
shopt -s nullglob
migrations=("$root"/app/migrations/[0-9][0-9][0-9]_*.sql)
(( ${#migrations[@]} > 0 )) || { echo 'No local migrations found; cannot verify compatibility.' >&2; exit 1; }
expected="$(for file in "${migrations[@]}"; do printf '%s\t%s\n' "$(basename "$file")" "$(sha256sum "$file" | cut -d ' ' -f 1)"; done | LC_ALL=C sort)"
project_tag="rji-${TPQ_COMPOSE_PROJECT}"
container=''
cleanup() { if [[ -n "$container" ]]; then docker stop "$container" >/dev/null 2>&1 || true; fi; }
trap cleanup EXIT

# The restore target has no network or persistent volume and is created only for this test.
container="$(docker run --rm -d --network none --tmpfs /var/lib/postgresql:rw,size="${TPQ_RESTORE_TMPFS_SIZE:-1g}" \
  -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=tpq_restore postgres:18-alpine)"
ready=false
for _ in {1..60}; do
  if docker exec "$container" pg_isready -U postgres -d tpq_restore >/dev/null 2>&1; then ready=true; break; fi
  sleep 1
done
[[ "$ready" == true ]] || { echo 'Isolated restore database did not become ready.' >&2; exit 1; }
restic dump --tag "$project_tag,rji-complete" latest tpq.dump | \
  docker exec -i "$container" pg_restore -U postgres -d tpq_restore --no-owner --no-privileges --exit-on-error
actual="$(docker exec "$container" psql -U postgres -d tpq_restore -At -c "select name || chr(9) || checksum from migration_history order by name collate \"C\"")"
[[ "$actual" == "$expected" ]] || { echo 'Restore succeeded, but migration history differs from this application. Review the backup and migrations before relying on it.' >&2; exit 1; }
echo "Isolated restore succeeded; ${#migrations[@]} migration checksums match this application. No existing database was changed."
