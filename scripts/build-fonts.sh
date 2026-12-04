#!/usr/bin/env bash
# Builds the static Archivo instances listed in DESIGN.md (typography.files).
# React Native on Android cannot set variable-font axes, so each width/weight pair
# becomes its own TTF. Source: Archivo variable font, SIL OFL 1.1 (github.com/google/fonts).
# Requires: curl, uv (runs fontTools without a global install).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/assets/fonts"
BASE="https://raw.githubusercontent.com/google/fonts/main/ofl/archivo"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

curl -fsSL -o "$WORK/Archivo.ttf" "$BASE/Archivo%5Bwdth,wght%5D.ttf"
curl -fsSL -o "$OUT/OFL.txt" "$BASE/OFL.txt"

# name | wdth | wght
INSTANCES=(
  "Archivo-Regular|100|400"
  "Archivo-SemiBold|100|600"
  "Archivo-SemiCondensed-SemiBold|87.5|600"
  "Archivo-Condensed-ExtraBold|75|800"
  "Archivo-ExtraCondensed-ExtraBold|62.5|800"
)

for entry in "${INSTANCES[@]}"; do
  IFS='|' read -r name wdth wght <<<"$entry"
  uvx --quiet --from fonttools fonttools varLib.instancer \
    "$WORK/Archivo.ttf" "wdth=$wdth" "wght=$wght" --static \
    --update-name-table -o "$OUT/$name.ttf"
  echo "built $name.ttf"
done
