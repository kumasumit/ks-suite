---
type: Plan
title: Live Handoff State
description: Live relay state: one writer per repository (provider and session label), who holds each device, the rules for an explicit transfer, and the queue.
tags: [handoff, relay, lock, state]
---

# Live Handoff State

> Overwrite this file on every sprint boundary, subagent launch/completion, `/compact`, or quota stop. Always run `node scripts/suite-status.mjs --devices` first to verify ground truth in <2 s; its ahead/behind counts are only as fresh as the last fetch (add `--fetch` for a current reading).

The record of who may write is the table below, nothing else. It is per repository, names the provider **and** the session, and changes only by an explicit transfer (next section). A session that is not the writer of a repository is read-only there. The private review record (`ks-suite-private/astra-architect-review.md`) is kept by the single writer of `ks-suite-private`; the independent reviewer may write only that record, under its standing permission, and nothing else.

## Writer locks (per repository)

Times are IST from `date`. A row is `none` when nobody holds the repository; the checkpoint link says where its last holder stopped. "Head" is `origin/dev` (`origin/main` for `ks-suite-private`) when the row was written, not necessarily where the writer started: a writer records its own base SHA in its row when it takes the repository. Unknown is written as `unknown`, never guessed.

| Repository | Writer: provider and session | Since (IST) | Base / head SHA | Checkpoint |
|---|---|---|---|---|
| `ks-suite` (root) | claude: root implementer, REV-20261214-01 items 1 to 10 (detached worktree). The orchestrator reads the root and writes only this file | 2026-12-14 19:52 | `205a49d` / `fa82f9e` | `specs/log.md`, `git log origin/dev` |
| `ks-suite-private` | claude: orchestrator, single writer of the private repository (owner, 2026-12-14 19:51). The reviewer writes only `astra-architect-review.md` | 2026-12-14 19:51 | unknown / `3fd2600` | the review record's last entry |
| `ks-utility` | claude: subagent, encrypted offline downloads core (the 14:45 batch below) | 2026-12-14 about 14:45 | unknown / `10d040c` | `progress.md`, ks-utility `specs/` |
| `ks-streamflix` | claude: subagents of the 14:45 batch below (DEV 1.11.0 device checks, PDF viewer and pin, Documents search, library rename), each on its own files | 2026-12-14 about 14:45 | unknown / `e3bd9c2` | `progress.md`, "Running now" below |
| `ks-zipextractor` | claude: ZipExtractor 1.1.0 session | unknown | unknown / `2d8e078` | its repository's `specs/progress.md` |
| `ks-jaiplayer` | none: the AST-008 status-producer update was pushed 2026-12-14 19:54 and its writer stopped | 2026-12-14 19:54 | unknown / `74e28ac` | the commit |
| `ks-download-manager` | none: the AST-008 status-producer update was pushed 2026-12-14 19:54 and its writer stopped | 2026-12-14 19:54 | unknown / `6671de6` | the commit |
| `ks-forge` | none | unknown | unknown / `249f67f` | `progress.md` |
| `ks-beam`, `ks-tv-launcher`, `ks-vault`, `ks-expense-manager` | none: paused, frozen until the owner activates them | n/a | n/a | n/a |

neon (Antigravity) holds nothing: its Gemini weekly limit is used up until about 2026-12-19 (owner, 2026-12-14). It takes a repository only by an explicit transfer.

## Devices (exclusive use)

A device used by a test round has one holder at a time. A session takes a device only when its row says `free` or the holder hands it over, and records what it leaves on it (its `aiDevTest` files, installed DEV apps) when it gives it back. Details of each device live in the section below until they move to the private repository.

| Device | Holder: provider and session | Since (IST) | Until (IST) | Left on it |
|---|---|---|---|---|
| Windows laptop | claude: ZipExtractor 1.1.0 session (the AST-T-001 tester used it 19:40 to 19:50 and gave it back) | 2026-12-14 19:50 | about 21:15 | its DEV app and `aiDevTest` files; no scheduled tasks |
| Google TV | claude: StreamFlix TV round | unknown | 20:45 at the latest | StreamFlix DEV and test clips in `aiDevTest` |
| Pixel | unknown: confirm with the StreamFlix device-check session | unknown | unknown | StreamFlix DEV |
| Mac | shared; no exclusive holder. DEV apps install only to `~/Applications/aiDevTest` | n/a | n/a | n/a |

## Transfer of the writer role (owner, 2026-12-14)

The writer table is the only signal. A role moves **only by an explicit transfer**. Inactivity, a silent session and quota exhaustion are never a transfer.

1. **Handing over:** the writer finishes or stops in-flight work, commits and pushes what passes its checks, writes a checkpoint (last completed step, exact revision, uncommitted work and where it is, next command or decision, evidence, devices held) in this file or the repository's `specs/progress.md`, then sets its row to `none` with the checkpoint link and the time.
2. **Taking over:** only from a row that reads `none` with a checkpoint, or when the owner names the new writer in chat. The new writer reads this file and the latest commits, runs `node scripts/suite-status.mjs --devices`, checks the checkpoint against the checkout, then sets the row to its own provider and session label, the time from `date` and its base SHA, and continues the queue. If the checkpoint and the checkout disagree it stops and tells the owner. Until then it is read-only.
3. **Quota exhaustion (owner, 2026-12-14, D43):** a session that runs out of quota stops, writes its checkpoint here, and notifies the owner. There is no automatic takeover: the owner names the next writer.
4. Never two writers in one repository. A subagent works only in the one repository it was given, and its row names it.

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
- Suite ground truth: `node scripts/suite-status.mjs [--devices] [--json] [--fetch] [--strict]` (`--fetch` makes ahead/behind current, otherwise they show their fetch age; `--strict` fails on a pin that is not ok or dev-pin: `specs/cross-repo.md`, "Reading an app's pin")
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
