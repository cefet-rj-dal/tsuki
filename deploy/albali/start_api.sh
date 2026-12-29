#!/bin/sh
set -eu
cd "$(dirname "$0")"
chmod 600 api.env database.env
compose() {
  docker --context rootless compose -f compose.database.yml -f compose.api.yml "$@"
}
compose config --quiet
# Refuse to start against an empty database or a failed migration history.
ready=$(compose exec -T postgres psql -U tsuki -d tsuki -At -v ON_ERROR_STOP=1 \
  -c "SELECT count(*) FROM hanafuda.flyway_schema_history WHERE version IN ('7','8') AND success;")
if [ "$ready" != '2' ]; then
  echo 'Expected restored migrations V7/V8. API not started.' >&2
  exit 1
fi
compose up -d --build backend
echo 'API container started. Waiting for HTTP health check...'
attempt=0
until curl --fail --silent --show-error --max-time 5 http://127.0.0.1:18080/actuator/health; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 36 ]; then
    echo 'Health check failed. Inspect backend logs; do not change the live site.' >&2
    compose ps
    exit 1
  fi
  sleep 5
done
printf '\n'
compose ps
