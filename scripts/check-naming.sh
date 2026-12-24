#!/usr/bin/env bash
# Naming guard. Fails if the upstream project's name appears anywhere that
# reaches GitHub from now on: file contents or file names. Published history
# is left out: it can't change, so checking it only kept CI red.
#
# The name is stored encoded on purpose. Written out literally, this script
# would be the one file in the repo that breaks its own rule.
#
#   bash scripts/check-naming.sh
set -uo pipefail

WORD="$(printf '%s' 'c2NyZWVuaXR5' | base64 -d)"
fail=0

report() {
  echo "FAIL: $1"
  sed 's/^/    /' <<<"$2" | head -20
  fail=1
}

hits="$(git grep -il -e "$WORD" -- . 2>/dev/null || true)"
[ -n "$hits" ] && report "file contents" "$hits"

hits="$(git ls-files | grep -i -e "$WORD" || true)"
[ -n "$hits" ] && report "file names" "$hits"

if [ "$fail" -ne 0 ]; then
  echo
  echo "The upstream project's name must never reach this repository."
  exit 1
fi
echo "naming guard: clean"
