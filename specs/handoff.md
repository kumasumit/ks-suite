---
type: Plan
title: Live Handoff State
description: Compact live relay state for seamless takeover between Antigravity (Neon) and Claude Code (Lord Opus).
tags: [handoff, relay, opus, neon, state]
---

# Live Handoff State

> Overwrite this file on every sprint boundary, subagent launch/completion, `/compact`, or quota handoff. Always run `node scripts/suite-status.mjs --devices` first to verify ground truth in <2 s.

- **Active Orchestrator / Writer Lock:** `claude` since 2026-12-14 14:39 IST (owner: neon's Antigravity Gemini weekly limit is used up until about 2026-12-19; Claude continues the queue). neon: do not write to any repo until this reads `none`.
- **Last Verified Checkpoint:** `2026-12-14 13:50 IST`: KS JaiPlayer 1.16.2 released (Android, Google TV, macOS, Windows) and KS Download Manager 0.6.5 released (macOS, Windows; the 0.6.4 platform tags stopped at the changelog check, never published). Every device has only production builds of both, except StreamFlix DEV still on the Pixel. All repos clean and pushed.

## Switching between neon and Claude (owner, 2026-12-14)
The writer lock above is the only signal. It reads `claude`, `neon` or `none`, with who set it and when.
1. **Handing over:** before its quota ends, or at 13:50 IST today for Claude, the writer finishes or stops in-flight work, commits and pushes what passes its checks, writes down what is uncommitted and where, updates the queue below, and sets the lock to `none`.
2. **Taking over:** the next writer reads this file and the latest commits, runs `node scripts/suite-status.mjs --devices`, sets the lock to its own name with the time, and continues the queue. It starts no new work.
3. **Claude's watch:** from 14:00 IST, a check every 20 minutes in Claude's session. If the lock reads `neon`, Claude stays idle. If it reads `none` after neon held it, or neon's transcript shows `RESOURCE_EXHAUSTED`, Claude takes the lock and continues, with Sonnet subagents for routine work. If neon has not taken the lock by 14:30, Claude tells the owner.
4. Never two writers in one repo at a time. A subagent works only in the one repo it was given.

## Active Queue (in execution order)
**Running now (claude subagents, from about 14:45 IST; each stops by 16:30–17:00 and writes its status):** StreamFlix DEV 1.11.0 device checks (Mac, TV, Pixel, Windows; SF-075 on the TV first) · PDF in the Documents viewer + ks-utility pin to dev head + KU-042 message (ks-streamflix client) · Documents search and thumbnails (ks-streamflix server) · renamable library names and six kinds (ks-streamflix) · encrypted offline downloads core (ks-utility).

1. **`ks-streamflix` DEV 1.11.0 device check** (run [49234581038](https://github.com/kumasumit/ks-streamflix/actions/runs/49234581038), green, head `adf7146`, ks-utility pin `f78daba`, caller `@dev`). Not yet on any device. Check on Pixel, Lumio TV, Mac (DEV server in `~/Applications/aiDevTest`), Windows:
   - SF-075 (owner found 12:38): Slow Horses S4E1 (Tracks after the clusters) must play on the TV via the server remux. Test copy: `/sdcard/aiDevTest/s4e1.mkv` on the TV (keep until verified); point a DEV server at a copy in `~/aiDevTest`.
   - SF-073 (Word/Excel preview on phone and TV), SF-074 (no-app message, TV Back guard: confirm Back never leaves the app), the reader on desktop (click-through was blocked by computer-use approval).
   - Hindi crawl and CSV on TV not done in the last round. Use the fixed `device-screen-crawl` skill (`14e00a6`).
   - The TV's StreamFlix DEV app was uninstalled at the owner's request: install fresh.
2. **`ks-utility` `dev` (untagged), ahead of v0.28.0:** `f78daba` KU-041 SAX OOXML, `b1cdf33` prepush runs engines, `ecc99af..173d3c0` PDF via OS renderers (macOS CoreGraphics helper, Windows one long-lived PowerShell per open document, owner-approved; Android module `file-engine-android`), `5a20b88` KU-042 playback-engine fails fast on Matroska with Tracks after clusters (`unsupportedLayout`). Next: device check of Android PDF and KU-042 in a DEV build; a no-track timeout is optional. Apps must add `packaging { resources { excludes += "natives/macos-arm64/**" } }` on Android (see ks-utility `specs/file-engine.md`, "Owner decisions").
3. **HomeHub build-out (`ks-streamflix`, plan `specs/plan-homehub.md`):** owner decided 2026-12-14: six library kinds (Music Videos stays; Songs = audio and lyric videos), "Series" is the default name of the `shows` kind and each library can be renamed on the dashboard (kind IDs never change); document viewer must be stable, fast and pleasant (plan section 2). Next: PDF in the viewer (move pin past `173d3c0`, add the Android exclude; PDFs on phone/TV show the no-app message until then), Documents search and thumbnails on the server, the rename (display name only; keep `.app`/install folders and `ks-streamflix-` release file names one release after SF-072), encrypted offline downloads (owner wants high effort for downloads and the rename).
4. **Before any StreamFlix production release:** ks-utility tagged after the owner's approval, pin moved to the tag, release caller back to `@main`.
5. **On hold:** `../ks-suite-private/plan-tier1-linux.md`.

## Standardized Wrappers (never re-invent commands)
- Suite ground truth: `node scripts/suite-status.mjs [--devices] [--json]`
- GitHub CLI (auto-picks `kumasumit` vs `kumarsumit17`): `scripts/gh-ks.sh <repo> <args...>`
- Windows 11 (`Sumit-PC`): `node scripts/win-test.mjs <doctor|push|install-msi|uninstall-msi|run-ui-task> ...` (`run-ui-task` exits 0 only for the current run's PASS; contract in `specs/testing.md`)
- Mac DEV `.dmg` install (`~/Applications/aiDevTest/`): `scripts/install-dev-mac.sh <dmg>` (stages and verifies first, restores the old app on failure, refuses a running app and symlinks)
- ADB TV + mDNS Pixel connect: `scripts/adb-devices.sh`
- Private registry/diagrams commit+backup: `node scripts/architecture.mjs save "<msg>" [-- <paths>]` (run from `KS-Suite/`; commits only the paths named, default `architecture.md` and `architecture.png`; `specs/working-method.md`, "Saving to the private repository")

## Devices & Pending Owner Gates
- **Lumio TV** `192.168.1.7:5555`: production only (JaiPlayer 1.16.2, StreamFlix 1.10.0); test clips in `/sdcard/aiDevTest`.
- **Pixel 11** (Android 17, wireless debugging via `scripts/adb-devices.sh`): JaiPlayer 1.16.2, StreamFlix 1.10.0 and StreamFlix DEV.
- **Mac:** JaiPlayer 1.16.2 and Download Manager 0.6.5 in `/Applications`; StreamFlix DEV and Server DEV in `~/Applications/aiDevTest`; old versions in the Trash.
- **Sumit-PC:** JaiPlayer 1.16.2, Download Manager 0.6.5, StreamFlix Server 1.10.0, Forge 0.4.1, ZipExtractor 1.0.0; no DEV apps; no scheduled tasks. Per-machine MSIs on the desktop need `node scripts/win-test.mjs run-ui-task <ps1> <status> <sec> highest`.
- **Owner gates pending:** none. Next: approval of StreamFlix and ks-utility releases after their DEV checks.
