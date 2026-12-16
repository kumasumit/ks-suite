#!/bin/bash
# Owner-aware GitHub CLI wrapper for KS-Suite without mutating global `gh auth switch`.
# Usage:
#   scripts/gh-ks.sh <repo-name-or-slug> <gh-subcommand...>
# Examples:
#   scripts/gh-ks.sh ks-zipextractor release list
#   scripts/gh-ks.sh ks-tv-launcher repo view --json defaultBranchRef
set -euo pipefail

repo_arg="${1:?usage: gh-ks.sh <repo> <gh args...>}"
shift

case "$repo_arg" in
  kslabs-apps/*) slug="$repo_arg"; owner="kumasumit" ;; # an organization has no login of its own: its admin's
  */*) slug="$repo_arg"; owner="${repo_arg%%/*}" ;;
  *) owner="kumasumit"; slug="kumasumit/$repo_arg" ;;
esac

token="$(gh auth token --user "$owner" 2>/dev/null || true)"
if [[ -z "$token" ]]; then
  echo "gh-ks.sh: no token in keyring for GitHub user '$owner'. Run: gh auth login" >&2
  exit 1
fi

export GH_TOKEN="$token"
# Inject -R <slug> automatically unless caller already passed -R / --repo or calls top-level api/auth
case "${1:-}" in
  api|auth|search) exec gh "$@" ;;
  *)
    for a in "$@"; do
      if [[ "$a" == "-R" || "$a" == "--repo" || "$a" == --repo=* ]]; then
        exec gh "$@"
      fi
    done
    exec gh "$@" -R "$slug"
    ;;
esac
