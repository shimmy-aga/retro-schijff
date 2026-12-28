#!/usr/bin/env bash
set -euo pipefail

image=${1:?Usage: bash tests/verify-image.sh IMAGE}
state=$(mktemp -d)
container="retro-image-test-${state##*/}"
volume="$container-data"

cleanup() {
  local status=$?
  if (( status != 0 )); then docker logs "$container" >&2 || true; fi
  docker rm -f "$container" >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
  rm -f "$state/score.json"
  rmdir "$state"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

start() {
  docker run --detach --pull=never --name "$container" \
    --publish 127.0.0.1::3000 --mount "type=volume,source=$volume,target=/app/data" "$image"
  base_url="http://$(docker port "$container" 3000/tcp)"
  # Docker can reset the first connection before Next.js starts listening.
  curl --silent --show-error --fail --max-time 2 --retry 30 --retry-all-errors --retry-max-time 30 \
    --retry-delay 1 "$base_url/api/scores" >/dev/null
}

docker volume create "$volume" >/dev/null
start
node tests/image-journey.mjs "$base_url" save "$state/score.json"
docker stop "$container" >/dev/null
docker rm "$container" >/dev/null
start
node tests/image-journey.mjs "$base_url" reload "$state/score.json"
