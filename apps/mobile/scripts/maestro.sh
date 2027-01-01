#!/usr/bin/env bash
# Runs one shard of .maestro/shards.json against the app on the booted device.
#   scripts/maestro.sh <android|ios> <shard> <output folder>
set -euo pipefail

platform="$1"
shard="$2"
out="$3"
version=2.13.0
digest=ccc536679ed35e3a84b7e9e5c364f2371204c291fb331fec8c00e3e496dda5ff
flows="$(cd "$(dirname "$0")/../.maestro" && pwd)"
expected="$(jq -er --arg p "$platform" --arg s "$shard" '.screens[$p][$s]' "$flows/shards.json")"
tool="$(mktemp -d)"

curl -fsSL -o "$tool/maestro.zip" \
  "https://github.com/mobile-dev-inc/maestro/releases/download/cli-$version/maestro.zip"
echo "$digest  $tool/maestro.zip" | shasum -a 256 -c -
unzip -q "$tool/maestro.zip" -d "$tool"

export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DISABLE_UPDATE_CHECK=true
export MAESTRO_DRIVER_STARTUP_TIMEOUT=300000
adb() { "$ANDROID_HOME/platform-tools/adb" "$@"; }

api=
logs=0
start_api() {
  if [ -n "$api" ]; then
    kill "$api" 2> /dev/null || true
    wait "$api" || true
  fi
  logs=$((logs + 1))
  local log="$out/local-api-$logs.log"
  node "$flows/../../api/scripts/local-api.ts" > "$log" 2>&1 &
  api=$!
  for _ in $(seq 60); do
    grep -q "^local API on " "$log" && return
    kill -0 "$api" 2> /dev/null || break
    sleep 1
  done
  cat "$log" >&2
  return 1
}

# <output folder> <flow> [maestro arguments]
run() {
  # dia.yaml counts accounts and games, so each try gets an empty database.
  if [ "$2" = dia ]; then
    # An app left open polls the empty API and mints a second account.
    if [ "$platform" = ios ]; then
      xcrun simctl terminate booted app.miolos || true
    else
      adb shell am force-stop app.miolos
    fi
    start_api || return
  fi
  "$tool/maestro/bin/maestro" test --test-output-dir "$out/$1" \
    -e "PLATFORM=$platform" "${@:3}" "$flows/$2.yaml"
}

# Prints the log line of a fault that says nothing about the app: the emulator
# dropped its adb link, the simulator missed the end of a touch and cancelled it,
# or it was too slow for Maestro's driver, which then dies. "touching" matters: a
# digitizer also disappears after every good touch. See ADR-0172.
device_fault() {
  local driver="testHttpServer\] : Failed to (get (list of active applications|screenshot):|resolve query: Timed out)"
  driver+="|maestro-driver-iosUITests-Runner \([0-9]+\) encountered an error"
  grep -rhsE -m1 "device offline|digitizer did disappear.* touching;|$driver" "$out/$1" |
    cut -c1-300
}

status=0
attempt() {
  run "$@" && ! device_fault "$1" && return
  if device_fault "$1"; then
    echo "$1: the device failed, not the app; running it once more"
    rm -rf "${out:?}/$1"
    [ "$platform" = ios ] || adb wait-for-device
    run "$@" && ! device_fault "$1" && return
  fi
  status=1
}

# A simulator stalls in its first ten minutes, and most failed iOS shards broke
# there. This run takes up most of them. See ADR-0172.
warm_up() {
  [ "$platform" = ios ] || return 0
  echo "warm-up: the result of this run does not count"
  run warm-up motor || true
  rm -rf "${out:?}/warm-up"
}

list() {
  jq -r --arg list "$1" '.[$list][]' "$flows/shards.json"
}

# <claro|escuro>
theme() {
  if [ "$platform" = ios ]; then
    xcrun simctl ui booted appearance "$([ "$1" = claro ] && echo light || echo dark)"
  else
    adb shell cmd uimode night "$([ "$1" = claro ] && echo no || echo yes)"
  fi
}

# <grande|normal>: the system's text size
text_size() {
  if [ "$platform" = ios ]; then
    xcrun simctl ui booted content_size "$([ "$1" = grande ] && echo extra-extra-extra-large || echo large)"
  else
    adb shell settings put system font_scale "$([ "$1" = grande ] && echo 2.0 || echo 1.0)"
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

# <size>
looks() {
  local tema flow
  for tema in claro escuro; do
    theme "$tema"
    for flow in $(list aparencia); do
      attempt "$flow-$1-$tema" "$flow" -e "SIZE=$1" -e "TEMA=$tema"
    done
  done
}

mkdir -p "$out"
cleanup() {
  kill "$api" 2> /dev/null || true
  text_size normal || true
  if [ "$platform" = android ]; then
    adb shell wm size reset
    adb shell wm density reset
  fi
}
trap cleanup EXIT
start_api
warm_up

case "$platform-$shard" in
  *-jogos)
    for flow in $(list jogos); do
      attempt "$flow" "$flow"
    done
    if [ "$platform" = android ]; then
      for flow in $(list android); do
        attempt "$flow" "$flow"
      done
      # The smallest phone, where twice the text has the least room.
      inside_bars 360 640
    fi
    theme claro
    text_size grande
    for flow in $(list textoGrande); do
      attempt "$flow" "$flow"
    done
    ;;
  android-390)
    inside_bars 390 844
    looks 390
    ;;
  android-360)
    inside_bars 360 640
    looks 360
    ;;
  ios-aparencia)
    # The iPhone 17 simulator, at its own size.
    looks 402
    ;;
esac

# The build may point somewhere else, or the platform may refuse plain http.
if ! grep -qs "^GET /app/status 200$" "$out"/local-api-*.log; then
  echo "the app never reached the local API" >&2
  status=1
fi

shots="$(find "$out" -name '*.png' -path '*takeScreenshot*' | wc -l)"
if [ "$shots" -lt "$expected" ]; then
  echo "expected $expected screenshots, found $shots" >&2
  status=1
fi
exit "$status"
