#!/usr/bin/env bash
# compile.sh — Compile all KoshCircle Compact contract variants
# Requires compactc (Compact compiler) to be installed and on PATH.
# Install: https://docs.midnight.network/develop/reference/compact/lang-ref#installation
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONTRACT_DIR="$(dirname "$SCRIPT_DIR")"
SRC_DIR="$CONTRACT_DIR/src"
MANAGED_DIR="$CONTRACT_DIR/managed"

# Check for compiler
if ! command -v compactc &> /dev/null; then
  echo "ERROR: compactc not found. Install the Compact compiler:"
  echo "  https://docs.midnight.network/develop/reference/compact/lang-ref#installation"
  exit 1
fi

echo "Compact compiler: $(compactc --version)"
echo ""

for variant in 4 8 16; do
  SRC_FILE="$SRC_DIR/kosh_circle_${variant}.compact"
  OUT_DIR="$MANAGED_DIR/kosh-${variant}"

  if [ ! -f "$SRC_FILE" ]; then
    echo "ERROR: Source file not found: $SRC_FILE"
    exit 1
  fi

  echo "Compiling kosh_circle_${variant}.compact → $OUT_DIR ..."
  mkdir -p "$OUT_DIR"
  compactc --target halo2 "$SRC_FILE" -o "$OUT_DIR"
  echo "  ✓ kosh-${variant} compiled"
done

echo ""
echo "All variants compiled successfully."
echo ""
echo "IMPORTANT: Copy proving keys to frontend public directory:"
echo "  cp -r managed/kosh-4/keys  ../../frontend/public/zkir/kosh-4/"
echo "  cp -r managed/kosh-8/keys  ../../frontend/public/zkir/kosh-8/"
echo "  cp -r managed/kosh-16/keys ../../frontend/public/zkir/kosh-16/"
