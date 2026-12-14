---
type: Plan
title: Live Handoff State
description: Compact live relay state for seamless takeover between Antigravity (Neon) and Claude Code (Lord Opus).
tags: [handoff, relay, opus, neon, state]
---

# Live Handoff State

> Overwrite this file on every sprint boundary, subagent launch/completion, `/compact`, or quota handoff. Always run `node scripts/suite-status.mjs --devices` first to verify ground truth in <2 s.

- **Active Orchestrator / Writer Lock:** `claude` since 2026-12-14 10:30 IST (neon and its subagents hit their quota at 10:19, resets about 13:36 IST). neon: do not write to any repo until this reads `none`.
- **Last Verified Checkpoint:** `2026-12-14 09:27 IST` — `ks-utility v0.28.0`, `ks-forge v0.4.1`, `ks-zipextractor v1.0.0` released & installed on Mac + `Sumit-PC` (`KS-Suite` `76ba7b2`, `ks-suite-private` `aad5e8a`).

## Switching between neon and Claude (owner, 2026-12-14)
The writer lock above is the only signal. It reads `claude`, `neon` or `none`, with who set it and when.
1. **Handing over:** before its quota ends, or at 13:50 IST today for Claude, the writer finishes or stops in-flight work, commits and pushes what passes its checks, writes down what is uncommitted and where, updates the queue below, and sets the lock to `none`.
2. **Taking over:** the next writer reads this file and the latest commits, runs `node scripts/suite-status.mjs --devices`, sets the lock to its own name with the time, and continues the queue. It starts no new work.
3. **Claude's watch:** from 14:00 IST, a check every 20 minutes in Claude's session. If the lock reads `neon`, Claude stays idle. If it reads `none` after neon held it, or neon's transcript shows `RESOURCE_EXHAUSTED`, Claude takes the lock and continues, with Sonnet subagents for routine work. If neon has not taken the lock by 14:30, Claude tells the owner.
4. Never two writers in one repo at a time. A subagent works only in the one repo it was given.

## Active Queue (in execution order)
1. **`ks-utility`:** done. `dev` @ `1997936` pushed by neon's worker (file-engine, encrypted playback-engine, KU-040, P1 CI fixes); untagged.
2. **`ks-jaiplayer`:** pushed by Claude (`a6cc489`, rebased on the bot's v0.28.0 pin move); DEV rehearsal 1.16.2 run [49216484124](https://github.com/kumasumit/ks-jaiplayer/actions/runs/49216484124).
3. **`ks-download-manager`:** pushed by Claude (`cce7700`); DEV rehearsal 0.6.4 run [49216488028](https://github.com/kumasumit/ks-download-manager/actions/runs/49216488028).
3b. **`ks-forge` `81139db`, `ks-zipextractor` `4d507e6`:** pushed by Claude (CI/script alignment only; both released today, no DEV build needed).
4. **`ks-streamflix` → `KS HomeHub` (Claude continuing; neon's worker stopped at 10:19 with its work uncommitted):**
   - Done and pushed `f99a30c`: neon's worker's fixes (SF-057, SF-062 to SF-066, SF-068, firewall dedupe, Windows Beta dropped, P2 config). Claude fixed one regression in its SF-064 change (discovery re-pointed a saved server at the second copy of a moved server; `MovedServerTest` failed). ks-utility pinned to `dev` `1997936`, release caller `@dev` (move both back to the tag/`@main` before production). DEV build 1.10.1 run [49217517875](https://github.com/kumasumit/ks-streamflix/actions/runs/49217517875).
   - Committed after it (`d2ee482` SF-072 updater takes `ks-homehub-` files; `432fe46` in-app reader for TXT/MD/CSV/DOCX/XLSX via file-engine, DOC/XLS message). Push after prepush passes.
   - `ks-suite.json` keeps the name "KS StreamFlix" until the rename ships (neon's worker had renamed it early).
   - Not started: the rename (keep `.app`/install folder names, which updater and firewall depend on; keep release file names `ks-streamflix-` for one release after SF-072 ships), PDF via OS renderers, encrypted offline downloads (owner asked for high effort there), Documents search and thumbnails on the server.
   - Owner decided 2026-12-14 (ks-streamflix `d138ea9`, plan-homehub.md): six library kinds, Music Videos stays (Songs = audio and lyric videos); "Series" is the default name of the `shows` kind and each library can be renamed on the dashboard. Kind IDs never change.
   - SF-073 fixed `76a2ff6` (ks-utility `f78daba`, SAX file-engine; Word/Excel preview on phone and TV too). PDF in file-engine (OS renderers) in progress in ks-utility by a Claude Opus subagent, status in ks-utility `specs/file-engine.md`, "PDF status (2026-12-14)".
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
