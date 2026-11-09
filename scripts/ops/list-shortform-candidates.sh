#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
MEDIA_DIR="${TRENDZIP_MEDIA_DIR:-$REPO_ROOT/media}"
NPM_BIN="${TRENDZIP_NPM_BIN:-npm}"

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  printf 'Usage: ./scripts/ops/list-shortform-candidates.sh\nLists fresh candidates and recent-topic exclusions without Gemini or draft reservation.\n'
  exit 0
fi
[[ $# -eq 0 ]] || { printf 'Error: This command takes no arguments.\n' >&2; exit 1; }
cd "$MEDIA_DIR"
exec "$NPM_BIN" --silent run draft:candidates
