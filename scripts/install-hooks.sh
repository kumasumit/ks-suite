#!/bin/sh
# Installs a local pre-commit hook: when the private ks-suite-private/ folder (a sibling of KS-Suite/)
# exists, every ks-suite commit first checks that its Mermaid diagrams render and its PNG is current.
# It also refuses a commit that includes the old private folder .ks-private/. Run once per clone: sh scripts/install-hooks.sh
set -e
root="$(git rev-parse --show-toplevel)"
hook="$root/.git/hooks/pre-commit"
cat > "$hook" <<'HOOK'
#!/bin/sh
root="$(git rev-parse --show-toplevel)"
if git diff --cached --name-only | grep -Eq '^\.ks-private(/|$)'; then
  echo "pre-commit: .ks-private/ is private and must never be committed." >&2; exit 1
fi
[ -f "${KS_PRIVATE_DIR:-$root/../ks-suite-private}/architecture.md" ] || exit 0
if [ ! -x "$root/scripts/node_modules/.bin/mmdc" ]; then
  echo "pre-commit: Mermaid CLI missing (npm ci in scripts/); architecture check skipped." >&2; exit 0
fi
node "$root/scripts/architecture.mjs" check
HOOK
chmod +x "$hook"
echo "Installed $hook"
