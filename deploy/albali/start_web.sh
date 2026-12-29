#!/bin/sh
set -eu
cd "$(dirname "$0")"
compose() {
  docker --context rootless compose -f compose.database.yml -f compose.api.yml -f compose.web.yml "$@"
}
compose config --quiet
# Backend must already be healthy. Do not implicitly start an unvalidated API.
curl --fail --silent --show-error --max-time 10 http://127.0.0.1:18080/actuator/health
printf '\n'
compose up -d --build --no-deps --wait frontend
curl --fail --silent --show-error --max-time 15 http://127.0.0.1:18000/tsuki-hanafuda/api/actuator/health
printf '\n'
compose ps
