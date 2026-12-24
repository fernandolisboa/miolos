#!/usr/bin/env bash
# Runs the flows in .maestro against the app on the booted device.
#   scripts/maestro.sh <android|ios> <output folder>
set -euo pipefail

platform="$1"
out="$2"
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
run() {
  "$tool/maestro/bin/maestro" test --test-output-dir "$out/$1" \
    -e "PLATFORM=$platform" "$flows/$1.yaml"
}

status=0
for flow in galeria motor atualizar; do
  run "$flow" && continue
  # The emulator drops its adb link now and then and Maestro does not reconnect.
  # Only that failure earns a second try.
  if grep -rqs "device offline" "$out/$flow"; then
    rm -rf "${out:?}/$flow"
    "$ANDROID_HOME/platform-tools/adb" wait-for-device
    run "$flow" && continue
  fi
  status=1
done
shots="$(find "$out" -name '*.png' | wc -l)"
if [ "$shots" -lt 9 ]; then
  echo "expected 9 screenshots, found $shots" >&2
  status=1
fi
exit "$status"
