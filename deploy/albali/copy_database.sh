#!/bin/sh
# Restore only into a fresh destination. Never deletes an existing database.
set -eu
cd "$(dirname "$0")"
umask 077
chmod 600 database.env
mkdir -p backups
chmod 700 backups
backup=${1:-}
if [ -n "$backup" ]; then
  case "$backup" in
    */*|..*) echo 'Pass only a backup filename from the backups directory.' >&2; exit 1 ;;
  esac
  test -s "backups/$backup"
  chmod 600 "backups/$backup"
else
backup="hanafuda-$(date -u +%Y%m%dT%H%M%SZ).dump"
chmod 600 source.env

# Read-only export of application schema, including Flyway history.
# Container networking lets this run independently of local client packages.
docker --context rootless run --rm \
  --env-file source.env \
  -v "$PWD/backups:/backup" postgres:17 \
  pg_dump --format=custom --no-owner --no-acl --schema=hanafuda \
  --file="/backup/$backup"
fi

# Verify the archive before starting the destination database.
docker --context rootless run --rm -v "$PWD/backups:/backup:ro" postgres:17 \
  pg_restore --list "/backup/$backup" > /dev/null

docker --context rootless compose -f compose.database.yml up -d --wait postgres
existing=$(docker --context rootless compose -f compose.database.yml exec -T postgres \
  psql -U tsuki -d tsuki -Atc "SELECT count(*) FROM information_schema.schemata WHERE schema_name='hanafuda'")
if [ "$existing" != '0' ]; then
  echo 'Destination already contains hanafuda. Restore cancelled; nothing deleted.' >&2
  exit 1
fi
docker --context rootless compose -f compose.database.yml exec -T postgres \
  pg_restore -U tsuki -d tsuki --no-owner --no-acl --exit-on-error --single-transaction < "backups/$backup"
docker --context rootless compose -f compose.database.yml exec -T postgres \
  psql -U tsuki -d tsuki -v ON_ERROR_STOP=1 \
  -c 'SELECT version, description, success FROM hanafuda.flyway_schema_history ORDER BY installed_rank;' \
  -c 'SELECT role, count(*) FROM hanafuda.users GROUP BY role ORDER BY role;'
echo 'Database copy restored. Application has NOT been started.'
