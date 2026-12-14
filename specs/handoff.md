---
type: Plan
title: Live Handoff State
description: Compact live relay state for seamless takeover between Antigravity (Neon) and Claude Code (Lord Opus).
tags: [handoff, relay, opus, neon, state]
---

# Live Handoff State

> Overwrite this file on every sprint boundary, subagent launch/completion, `/compact`, or quota handoff. Always run `node scripts/suite-status.mjs --devices` first to verify ground truth in <2 s.

- **Active Orchestrator / Writer Lock:** `neon` (orchestrating parallel P0/P1/P2 + HomeHub sprint — active workers in `ks-utility`, `ks-streamflix`, and P2 apps; DO NOT edit those repos externally until `none`)
- **Last Verified Checkpoint:** `2026-12-14 09:27 IST` — `ks-utility v0.28.0`, `ks-forge v0.4.1`, `ks-zipextractor v1.0.0` released & installed on Mac + `Sumit-PC` (`KS-Suite` `76ba7b2`, `ks-suite-private` `aad5e8a`).

## Active Queue (in execution order)
1. **`ks-utility` (`dev` @ `84cad49` + P1 subagent running):** `kotlin/file-engine/` (`com.ks:file-engine`), `playback-engine` seekable `EncryptedMediaSource`, `KU-040`/`JP-021` `playback-ui` fix, plus P1 CI/cache/safety fixes → verify & push `dev`.
2. **`ks-jaiplayer` (`dev` @ `ddd1540` + P2 align):** `JP-010`, `JP-011`, `KU-037`/`KU-038` off UI thread, `ks-utility v0.28.0`, `dev-loop.sh` + `ci.yml` + `budgets.json` → push `dev` & run DEV build.
3. **`ks-download-manager` (`dev` @ `777e6b8` + P2 align):** `DM-024`, `DM-006`, `ks-utility v0.28.0`, `release.yml` `production-commit` + `rust-cache` → push `dev` & run DEV build.
4. **`ks-streamflix` → `KS HomeHub` (subagent building now):** pin `ks-utility` `dev` (`84cad49`), wire `file-engine` + encrypted `playback-engine`, Documents + 5/category encrypted offline downloads + `KS HomeHub` rename, fix `SF-057`/`SF-062`–`SF-068` + Win firewall deduplication + drop `windows: beta` → push `dev` & run DEV build.
5. **Multi-Device DEV Verification:** Pixel (awaiting Wireless Debugging ON), Lumio TV (`192.168.1.7:5555`), Mac (`~/Applications/aiDevTest/` via `scripts/install-dev-mac.sh`), Windows (`Sumit-PC` via `node scripts/win-test.mjs`).
6. **On Hold for Future Claude Opus:** `../ks-suite-private/plan-tier1-linux.md` (Tier 1 Linux Desktop & Server Beta rollout).

## Standardized Wrappers (never re-invent commands)
- Suite ground truth: `node scripts/suite-status.mjs [--devices] [--json]`
- GitHub CLI (auto-picks `kumasumit` vs `kumarsumit17`): `scripts/gh-ks.sh <repo> <args...>`
- Windows 11 (`Sumit-PC`): `node scripts/win-test.mjs <doctor|push|install-msi|uninstall-msi|run-ui-task> ...`
- Mac DEV `.dmg` install (`~/Applications/aiDevTest/`): `scripts/install-dev-mac.sh <dmg>`
- ADB TV + mDNS Pixel connect: `scripts/adb-devices.sh`
- Private registry/diagrams commit+backup: `node scripts/architecture.mjs save "<msg>"` (run from `KS-Suite/`)

## Devices & Pending Owner Gates
- **Lumio TV:** `192.168.1.7:5555` (connected).
- **Google Pixel:** owner toggling Wireless Debugging ON before APK testing.
- **Sumit-PC:** clean of DEV installers; PROD `KS StreamFlix Server 1.10.0`, `KS Forge 0.4.1`, `KS ZipExtractor 1.0.0`, `KS Download Manager 0.6.3`, `KS JaiPlayer 1.16.1`.
- **Owner Gates Pending:** None right now (next gate will be DEV verification results + `production` approvals after DEV wave).
