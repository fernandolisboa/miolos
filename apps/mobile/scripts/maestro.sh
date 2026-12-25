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
adb() { "$ANDROID_HOME/platform-tools/adb" "$@"; }

# <output folder> <flow> [maestro arguments]
run() {
  "$tool/maestro/bin/maestro" test --test-output-dir "$out/$1" \
    -e "PLATFORM=$platform" "${@:3}" "$flows/$2.yaml"
}

# Prints the log line of a fault that says nothing about the app: the emulator
# dropped its adb link, or the simulator missed the end of a touch and cancelled
# it. "touching" matters: a digitizer also disappears after every good touch.
# See ADR-0172.
device_fault() {
  grep -rhsE -m1 "device offline|digitizer did disappear.* touching;" "$out/$1" |
    cut -c1-300
}

status=0
attempt() {
  run "$@" && return
  if device_fault "$1"; then
    echo "$1: the device failed, not the app; running it once more"
    rm -rf "${out:?}/$1"
    [ "$platform" = ios ] || adb wait-for-device
    run "$@" && return
  fi
  status=1
}

# <claro|escuro>
theme() {
  if [ "$platform" = ios ]; then
    xcrun simctl ui booted appearance "$([ "$1" = claro ] && echo light || echo dark)"
  else
    adb shell cmd uimode night "$([ "$1" = claro ] && echo no || echo yes)"
  fi
}

# <dumpsys insets type>: the height of that system bar in pixels
bar() {
  local dump line
  dump="$(adb shell dumpsys window)"
  if ! line="$(grep -m1 -E "InsetsSource .*type=$1 " <<< "$dump")"; then
    echo "no $1 inset in dumpsys window" >&2
    return 1
  fi
  sed -E 's/.* frame=\[[0-9]+,([0-9]+)\]\[[0-9]+,([0-9]+)\].*/\1 \2/' <<< "$line" |
    awk '{ print $2 - $1 }'
}

# <width> <height> in dp of the area inside the system bars, at 320 dpi (2 px a dp)
inside_bars() {
  local width=$(($1 * 2)) height=$(($2 * 2)) bars=0 top bottom
  adb shell wm density 320
  # The bars are only known once the new size is in force, so it is set twice.
  for _ in 1 2; do
    adb shell wm size "${width}x$((height + bars))"
    sleep 5
    top="$(bar statusBars)"
    bottom="$(bar navigationBars)"
    bars=$((top + bottom))
  done
  adb shell wm size "${width}x$((height + bars))"
  sleep 5
  echo "inside the system bars: $1x$2 dp (screen ${width}x$((height + bars)) px at 320 dpi, status $top px, navigation $bottom px)"
}

# <size> <claro|escuro>
look() {
  theme "$2"
  for flow in aparencia sudoku-aparencia nonogram-aparencia cruzadinha-aparencia rainhas-aparencia campo-minado-aparencia termo-aparencia; do
    attempt "$flow-$1-$2" "$flow" -e "SIZE=$1" -e "TEMA=$2"
  done
}

for flow in galeria motor atualizar reiniciar sudoku nonogram cruzadinha rainhas campo-minado termo; do
  attempt "$flow" "$flow"
done

if [ "$platform" = android ]; then
  attempt sem-rede sem-rede
  trap 'adb shell wm size reset; adb shell wm density reset' EXIT
  for size in 390x844 360x640; do
    inside_bars "${size%x*}" "${size#*x}"
    look "${size%x*}" claro
    look "${size%x*}" escuro
  done
  expected=183
else
  # The iPhone 17 simulator, at its own size.
  look 402 claro
  look 402 escuro
  expected=102
fi

shots="$(find "$out" -name '*.png' -path '*takeScreenshot*' | wc -l)"
if [ "$shots" -lt "$expected" ]; then
  echo "expected $expected screenshots, found $shots" >&2
  status=1
fi
exit "$status"
