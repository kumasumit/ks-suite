#!/usr/bin/env bash
# Fresh-device bootstrap for KS-Suite: clones all active/paused sub-repos from
# suite-registry.json, wires hooks/skills/packages, and optionally configures host RAM caps.
set -euo pipefail

SUITE_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_ROOT="$(dirname "$SUITE_ROOT")"
REGISTRY="$SUITE_ROOT/suite-registry.json"
DRY_RUN=0
CONFIGURE_HOST=0

usage() {
  echo "Usage: scripts/bootstrap.sh [--dry-run] [--configure-host]" >&2
  exit 2
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1; shift ;;
    --configure-host) CONFIGURE_HOST=1; shift ;;
    -h|--help) usage ;;
    *) echo "Unknown option: $1" >&2; usage ;;
  esac
done

command -v node >/dev/null 2>&1 || { echo "ERROR: node is required" >&2; exit 1; }
command -v git >/dev/null 2>&1 || { echo "ERROR: git is required" >&2; exit 1; }
[[ -f "$REGISTRY" ]] || { echo "ERROR: Missing $REGISTRY" >&2; exit 1; }

echo "=== KS-Suite Bootstrap ($SUITE_ROOT) ==="

# Read utility + non-planned apps from suite-registry.json
REPOS_SPEC=$(node -e '
  const fs = require("fs");
  const r = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  if (r.utility) console.log(`${r.utility.id}|${r.utility.kind}|${r.utility.state}`);
  for (const a of (r.apps || [])) {
    if (a.state !== "planned") console.log(`${a.id}|${a.kind}|${a.state}`);
  }
' "$REGISTRY")

while IFS='|' read -r repo kind state; do
  [[ -z "$repo" ]] && continue
  DEST="$SUITE_ROOT/$repo"
  URL="https://github.com/kumasumit/${repo}.git"
  if [[ -d "$DEST/.git" ]]; then
    echo "OK (present): $repo ($kind, $state)"
    if [[ "$kind" == "kotlin" && $DRY_RUN -eq 0 ]]; then
      git -C "$DEST" submodule update --init --recursive >/dev/null 2>&1 || true
    fi
    continue
  fi
  if [[ $DRY_RUN -eq 1 ]]; then
    if [[ "$kind" == "kotlin" ]]; then
      echo "DRY-RUN: git clone --recursive $URL $DEST"
    else
      echo "DRY-RUN: git clone $URL $DEST"
    fi
  else
    echo "Cloning $repo ($kind)..."
    if [[ "$kind" == "kotlin" ]]; then
      git clone --recursive "$URL" "$DEST"
    else
      git clone "$URL" "$DEST"
    fi
  fi
done <<< "$REPOS_SPEC"

PRIVATE_DIR="${KS_PRIVATE_DIR:-$PROJECT_ROOT/ks-suite-private}"
if [[ -d "$PRIVATE_DIR/.git" ]]; then
  echo "OK (present): ks-suite-private"
  if [[ -x "$PRIVATE_DIR/skills/link.sh" ]]; then
    if [[ $DRY_RUN -eq 1 ]]; then
      echo "DRY-RUN: bash $PRIVATE_DIR/skills/link.sh"
    else
      bash "$PRIVATE_DIR/skills/link.sh" || true
    fi
  fi
else
  echo "NOTE: ks-suite-private not found at $PRIVATE_DIR"
  echo "      Clone it with: git clone https://github.com/kumasumit/ks-suite-private.git \"$PRIVATE_DIR\""
fi

if [[ -x "$SUITE_ROOT/scripts/install-hooks.sh" ]]; then
  if [[ $DRY_RUN -eq 1 ]]; then
    echo "DRY-RUN: sh $SUITE_ROOT/scripts/install-hooks.sh --all"
  else
    sh "$SUITE_ROOT/scripts/install-hooks.sh" --all || true
  fi
fi

if [[ ! -d "$SUITE_ROOT/scripts/node_modules" && -f "$SUITE_ROOT/scripts/package-lock.json" ]]; then
  if [[ $DRY_RUN -eq 1 ]]; then
    echo "DRY-RUN: npm ci --prefix $SUITE_ROOT/scripts"
  else
    npm ci --prefix "$SUITE_ROOT/scripts" --no-audit --no-fund
  fi
fi

if [[ $CONFIGURE_HOST -eq 1 ]]; then
  RAM_GB=16
  if [[ "$(uname -s)" == "Darwin" ]] && command -v sysctl >/dev/null 2>&1; then
    MEM_BYTES=$(sysctl -n hw.memsize 2>/dev/null || echo 17179869184)
    RAM_GB=$(( MEM_BYTES / 1024 / 1024 / 1024 ))
  elif [[ -r /proc/meminfo ]]; then
    MEM_KB=$(awk '/MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 16777216)
    RAM_GB=$(( MEM_KB / 1024 / 1024 ))
  fi
  GRADLE_XMX="-Xmx3g"
  KOTLIN_XMX="-Xmx2g"
  if [[ $RAM_GB -ge 24 ]]; then
    GRADLE_XMX="-Xmx4g"
    KOTLIN_XMX="-Xmx3g"
  fi
  if [[ $DRY_RUN -eq 1 ]]; then
    echo "DRY-RUN: configure ~/.gradle/gradle.properties ($GRADLE_XMX, $KOTLIN_XMX for ${RAM_GB}GB RAM) and ~/.cargo/config.toml"
  else
    mkdir -p "$HOME/.gradle" "$HOME/.cargo"
    node -e '
      const fs = require("fs");
      const gp = process.argv[1], gx = process.argv[2], kx = process.argv[3];
      const existing = fs.existsSync(gp) ? fs.readFileSync(gp, "utf8").split(/\r?\n/) : [];
      const map = new Map();
      for (const line of existing) {
        const t = line.trim();
        if (!t || t.startsWith("#") || !t.includes("=")) continue;
        const idx = line.indexOf("=");
        map.set(line.slice(0, idx).trim(), line.slice(idx + 1).trim());
      }
      if (!map.has("compose.desktop.packaging.checkJdkVendor")) map.set("compose.desktop.packaging.checkJdkVendor", "false");
      map.set("org.gradle.jvmargs", `${gx} -XX:MaxMetaspaceSize=768m -XX:+UseParallelGC`);
      map.set("kotlin.daemon.jvmargs", kx);
      map.set("org.gradle.caching", "true");
      map.set("org.gradle.configuration-cache", "true");
      map.set("ksp.incremental", "true");
      fs.writeFileSync(gp, Array.from(map.entries()).map(([k,v]) => `${k}=${v}`).join("\n") + "\n");
    ' "$HOME/.gradle/gradle.properties" "$GRADLE_XMX" "$KOTLIN_XMX"

    if [[ ! -f "$HOME/.cargo/config.toml" ]]; then
      {
        echo "[build]"
        if command -v sccache >/dev/null 2>&1; then
          echo 'rustc-wrapper = "sccache"'
        fi
        echo "jobs = 4"
      } > "$HOME/.cargo/config.toml"
    fi
    echo "Host toolchain caps configured for ${RAM_GB}GB RAM."
  fi
fi

if [[ $DRY_RUN -eq 0 ]]; then
  node "$SUITE_ROOT/scripts/suite-status.mjs" || true
  if [[ -d "$PRIVATE_DIR/.git" && -x "$SUITE_ROOT/scripts/node_modules/.bin/mmdc" ]]; then
    node "$SUITE_ROOT/scripts/architecture.mjs" check || true
  fi
fi
echo "Bootstrap finished."
