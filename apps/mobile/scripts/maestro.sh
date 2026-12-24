#!/usr/bin/env bash
# Runs the flows in .maestro against the app on the booted device.
#   scripts/maestro.sh <android|ios> <output folder>
set -euo pipefail

version=2.13.0
digest=ccc536679ed35e3a84b7e9e5c364f2371204c291fb331fec8c00e3e496dda5ff
flows="$(cd "$(dirname "$0")/../.maestro" && pwd)"
tool="$(mktemp -d)"

curl -fsSL -o "$tool/maestro.zip" \
  "https://github.com/mobile-dev-inc/maestro/releases/download/cli-$version/maestro.zip"
echo "$digest  $tool/maestro.zip" | shasum -a 256 -c -
unzip -q "$tool/maestro.zip" -d "$tool"

export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DISABLE_UPDATE_CHECK=1
export MAESTRO_DRIVER_STARTUP_TIMEOUT=300000
mkdir -p "$2"
cd "$2"
status=0
for flow in galeria motor; do
  "$tool/maestro/bin/maestro" test -e "PLATFORM=$1" "$flows/$flow.yaml" || status=1
done
exit "$status"
