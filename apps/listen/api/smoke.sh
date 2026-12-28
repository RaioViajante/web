#!/usr/bin/env bash
# Starts a built image as Cloud Run would and asks whether it is alive:
#   ./smoke.sh <image>
# The tests run on a full Java with no cache, so only this notices a module
# missing from the image's runtime, or a cache that Java quietly ignores
# (AOTMode=on makes that an error). It needs no database.
set -euo pipefail

container=$(docker run --detach --memory 512m --cpus 1 --read-only --tmpfs /tmp \
  --env JAVA_TOOL_OPTIONS=-XX:AOTMode=on --publish 127.0.0.1::8080 "$1")
trap 'docker rm --force "$container" >/dev/null' EXIT
address=$(docker port "$container" 8080/tcp)

if ! curl --fail --silent --show-error --retry 30 --retry-delay 1 --retry-all-errors \
  --max-time 5 "http://$address/api/health"; then
  docker logs "$container"
  exit 1
fi
echo
