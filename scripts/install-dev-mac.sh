#!/bin/bash
# Installs ANY verified KS-Suite DEV macOS app (.dmg) strictly into ~/Applications/aiDevTest/ (never /Applications).
# Usage: scripts/install-dev-mac.sh <file.dmg>
set -euo pipefail

dmg="${1:?usage: scripts/install-dev-mac.sh <file.dmg>}"
dest_dir="$HOME/Applications/aiDevTest"
[[ -f "$dmg" ]] || { echo "not a file: $dmg" >&2; exit 1; }
[[ "$dest_dir" == "$HOME/Applications/aiDevTest" ]] || { echo "unsafe dest_dir: $dest_dir" >&2; exit 1; }
mkdir -p "$dest_dir"

plist="$(hdiutil attach -nobrowse -readonly -plist "$dmg")"
mount="$(printf '%s' "$plist" | /usr/bin/python3 -c '
import plistlib, sys
for e in plistlib.loads(sys.stdin.buffer.read())["system-entities"]:
    if e.get("mount-point"): print(e["mount-point"]); break
')"
cleanup() { [[ -n "${mount:-}" && -d "${mount:-}" ]] && hdiutil detach -quiet "$mount" || true; }
trap cleanup EXIT

[[ -n "$mount" && -d "$mount" && "$mount" == /Volumes/* ]] || { echo "bad mount point: '$mount'" >&2; exit 1; }

shopt -s nullglob
apps=("$mount"/*.app)
[[ ${#apps[@]} -eq 1 ]] || { echo "expected exactly one .app in $mount, found ${#apps[@]}" >&2; exit 1; }
src="${apps[0]}"
name="$(basename "$src")"
[[ "$name" == "KS "*" DEV.app" ]] || { echo "refusing non-DEV app bundle name: '$name'" >&2; exit 1; }

bundle_id="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$src/Contents/Info.plist" 2>/dev/null || true)"
if ! [[ "$bundle_id" =~ ^com\.ks\.[a-z0-9.-]+\.dev$ ]]; then
  echo "refusing bundle ID '$bundle_id': expected com.ks.<app>.dev" >&2
  exit 1
fi

target="$dest_dir/$name"
if [[ -e "$target" ]]; then
  [[ "$target" == "$HOME/Applications/aiDevTest/KS "*" DEV.app" ]] || { echo "unexpected target: $target" >&2; exit 1; }
  rm -rf -- "${target:?}"
fi
ditto "$src" "$target"
xattr -dr com.apple.quarantine "$target" 2>/dev/null || true
echo "installed: $target ($bundle_id)"
