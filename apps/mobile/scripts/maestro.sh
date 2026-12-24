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

export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DISABLE_UPDATE_CHECK=true
export MAESTRO_DRIVER_STARTUP_TIMEOUT=300000
status=0
for flow in galeria motor; do
  "$tool/maestro/bin/maestro" test --test-output-dir "$2/$flow" \
    -e "PLATFORM=$1" "$flows/$flow.yaml" || status=1
done
shots="$(find "$2" -name '*.png' | wc -l)"
if [ "$shots" -lt 8 ]; then
  echo "expected 8 screenshots, found $shots" >&2
  status=1
fi
exit "$status"
