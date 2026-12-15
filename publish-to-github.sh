#!/usr/bin/env bash
# Publishes KS-Suite and all non-planned repositories from suite-registry.json to GitHub.
# Safe to re-run: repos that already exist on GitHub are only pushed, never recreated.
# Requires: brew install gh && gh auth login
set -euo pipefail

OWNER="kumasumit"
VISIBILITY="--public"

cd "$(dirname "$0")"
ROOT="$PWD"
REGISTRY="$ROOT/suite-registry.json"

command -v gh >/dev/null || { echo "GitHub CLI not found. Install: brew install gh"; exit 1; }
command -v node >/dev/null || { echo "Node.js not found."; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "Not signed in. Run: gh auth login"; exit 1; }
LOGIN="$(gh api user -q .login)"
[ "$LOGIN" = "$OWNER" ] || { echo "gh is signed in as '$LOGIN', expected '$OWNER'."; exit 1; }

publish() {  # publish <dir> <repo-name> <description>
  local dir="$1" name="$2" desc="$3"
  [ -d "$dir" ] || { echo "SKIP (not cloned): $name"; return 0; }
  echo; echo "=== $name ==="
  cd "$dir"
  [ -d .git ] || git init -b main

  if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
    git add -A
    git commit -m "chore: initial commit"
  fi

  if gh repo view "$OWNER/$name" >/dev/null 2>&1; then
    echo "Already on GitHub."
    git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$name.git"
  else
    gh repo create "$OWNER/$name" $VISIBILITY --description "$desc"
    git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$name.git"
  fi
  git push -u origin "$(git branch --show-current)"
  cd "$ROOT"
}

ROWS=$(node -e '
  const fs = require("fs");
  const r = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  for (const a of (r.apps || [])) {
    if (a.state !== "planned") {
      console.log(`${a.id}|${a.name} (${a.platforms.join(", ")}) — Part of KS-Suite`);
    }
  }
' "$REGISTRY")

while IFS='|' read -r repo desc; do
  [ -n "$repo" ] && publish "$repo" "$repo" "$desc"
done <<< "$ROWS"

publish ks-utility ks-utility "KS-Suite: common generic utility functions shared across the suite apps"
publish .          ks-suite   "KS-Suite: a family of privacy-focused apps, with links to every app repo"

echo; echo "Done: https://github.com/$OWNER/ks-suite"
