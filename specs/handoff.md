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
| `ks-suite` (root) | claude: main orchestrator (Opus, session of 2026-12-15 23:05), handoff rows only until the LinkedIn link | 2026-12-15 23:11 | `fcf943b` / `fcf943b` | `specs/build-memory-release-spec.md`, `suite-registry.json` |
| `ks-suite-private` | claude: main orchestrator (Opus, session of 2026-12-15 23:05); owner approved taking over the 2026-12-14 orchestrator's row in chat | 2026-12-15 23:11 | `a3f6131` / `a3f6131` | `astra-architect-review.md` |
| `ks-utility` | claude: main orchestrator (Opus, session of 2026-12-15 23:05) as the only integrator. AST-029 done (`6048fdd`, KU-074/KU-075), `v0.31.0` does not compile on Windows in Rust apps (KU-076); fixed, with a Windows Rust job in CI, in `v0.31.1`; `v0.31.2` at `47bb982` asks the Maven mirror first (KU-077); `main` = `dev` | 2026-12-16 01:55 | `47bb982` / `47bb982` | `progress.md`, `astra-architect-review.md` |
| `ks-streamflix` | none: v1.11.0 tagged (main `840eab0`, PR #8), release run `49378680101` waits only for the owner's production click; P3 follow-ups in `specs/issues.md`; next: D48 servers-only DEV packaging | 2026-12-15 01:10 | `271aaa8` / `840eab0` | `specs/progress.md`, PR #8 |
| `ks-zipextractor` | none: v1.1.0 published 2026-12-14 23:01 IST (tag at `5a051f5`), dev `cb527de` | 2026-12-14 23:58 | `cb527de` / `cb527de` | `specs/progress.md` |
| `ks-jaiplayer` | none: claude finished Phase 4 (AST-030..037, JP-032..040), release caller back at `@main` (`1e49298`); next DEV/release is 1.17.0 | 2026-12-15 00:40 | `51c4081` / `dbe2d0b` | `specs/progress.md`, `astra-architect-review.md` |
| `ks-download-manager` | none: `dm-checks.ps1` (`6e0bce7` DEV `49314878217`) passed `Sumit-PC` `VERDICT=PASS` (6/6 checks); DEV uninstalled (`AST-056`) | 2026-12-14 22:48 | `6e0bce7` / `6e0bce7` | `specs/progress.md` |
| `ks-forge` | claude: main orchestrator (Opus, session of 2026-12-15 23:05) as integrator. FG-011 to FG-017 pushed to `dev` (`71e840b`..`f52f58c`), D52 signing included but no certificate made yet; next: DEV build with the Mac, Windows and Hindi checks. Earlier state and owner decisions: claude pushed FG-009 (`ef1a58d`, `d9a2a13`: Tab completion offers `KS\ Project/` and `"KS Project"/`, PowerShell/cmd quoted only; fix-it hint after a split path; owner chose both forms), FG-010 (`5bbc447`: split panes clipped by the Settings `.row` style), DEV round `a1d45cb` (run 49446506676, 0.4.2: Windows PASS in PowerShell; Mac GUI checks NOT RUN, clicks refused as user interrupt). Next: DEV build with FG-010, Mac GUI checks, and fix the PowerShell row tag ("in double quotes" on a single-quoted row, `/` instead of `\`), the popup cut at a narrow pane edge. Owner decided 2026-12-15 08:40: single "Did you mean" bar for ordinary commands; for `grep` and delete commands (`rm`, `rmdir`, `del`, `rd`, `Remove-Item`) a drop-down of every reading with "Keep as typed" first and preselected, delete rows red with what they remove; accepting a delete row and pressing Enter opens a confirmation (folder name, file/folder counts and the first files, "permanently deletes", Cancel as default) before anything runs. Owner confirmed 08:45: the confirmation has three buttons, Cancel (default), Move to Trash (Recycle Bin on Windows) and Delete permanently (red); it always shows for deletes KS Forge suggested; a new Settings switch "Also confirm deletes I type" (off by default) extends it to typed `rm -r`/`rmdir`/`del`/`rd`/`Remove-Item` on a folder. Owner approved 08:55 for tonight: (a) macOS folder-access purpose strings (en/hi) and an "macOS is blocking this folder" bar with Open Privacy Settings; (b) a one-time Full Disk Access tip in Settings; (c) no paid Apple certificate: create a free self-signed code-signing certificate, store it only as a ks-forge GitHub secret (never printed or committed; encrypted backup in ~/KS-Suite-backups), sign every Mac build with it so macOS TCC grants survive in-app updates; (d) test: install build A, grant Full Disk Access, in-app update to build B, `ls ~/Downloads` must work with no prompt; also confirm the ad-hoc baseline loses it. If (d) passes, offer the same certificate to the other Mac apps. | 2026-12-16 00:15 | `00539ce` / `00539ce` | `specs/progress.md` |
| `ks-beam`, `ks-tv-launcher`, `ks-vault`, `ks-expense-manager`, plus `ks-jaiplayer` and `ks-zipextractor` | claude: main orchestrator (Opus, session of 2026-12-15 23:05), one Sonnet worker, for the agent config sync only, and the D53 pilot on `ks-vault` (owner go-ahead in chat). The paused apps stay paused otherwise | 2026-12-16 00:33 | `dev` at the `v0.31.0` move | `ks-suite-private/architect-queue.md` ARC-003 |

neon (Antigravity) completed tasks #1 and #2 and released all locks at 22:48. claude resumed at 23:02 IST and took the rows above from their checkpoints. `ks-zipextractor` v1.1.0 run `49341161281` waits only at the owner's production gate (no writer needed).

Local clones moved by the owner at 07:24 on 2026-12-15 to `Projects/KS Project/` (KS-Suite with the apps and ks-utility inside, ks-suite-private beside it); recloned from GitHub at 07:30.

## Devices (exclusive use)

A device used by a test round has one holder at a time. A session takes a device only when its row says `free` or the holder hands it over, and records what it leaves on it (its `aiDevTest` files, installed DEV apps) when it gives it back. Addresses, host names and installed versions are private: `ks-suite-private/devices.md`.

| Device | Holder: provider and session | Since (IST) | Until (IST) | Left on it |
|---|---|---|---|---|
| Windows laptop | free; owner switches it off at 09:00 | 2026-12-15 08:50 | n/a | KS JaiPlayer DEV 1.16.3-dev+e9a2084; KS Forge DEV 0.4.2-dev+dbd0d93 (per-user); test files in `C:\ks-windows-test\` |
| Google TV | free; sleep settings restored (600000 / 1200000 / 14400000) | 2026-12-15 08:50 | n/a | StreamFlix DEV and test clips in `aiDevTest`; KS JaiPlayer DEV on system language; `/sdcard/Movies/aiDevTest/jp-test-clip.mp4` |
| Pixel | free; stay-awake-while-charging off again; owner may turn wireless debugging off (turn it on before evening tests) | 2026-12-15 08:50 | n/a | StreamFlix PROD; StreamFlix DEV `cfecc47` (English, auto-rotate off); KS JaiPlayer DEV; test files in `/sdcard/aiDevTest` |
| Mac | shared; no exclusive holder; owner restarts it after 18:00 2026-12-15. DEV apps install only to `~/Applications/aiDevTest` | n/a | n/a | `~/Applications/aiDevTest/KS ZipExtractor DEV.app` (`1.1.0-dev+dd8da36`) + `~/aiDevTest/zipextractor-v11` | KS Forge DEV 0.4.2 in `~/Applications/aiDevTest`; `~/aiDevTest/forge`.

## Transfer of the writer role (owner, 2026-12-14)

The writer table is the only signal. A role moves **only by an explicit transfer**. Inactivity, a silent session and quota exhaustion are never a transfer.

1. **Handing over:** the writer finishes or stops in-flight work, commits and pushes what passes its checks, writes a checkpoint (last completed step, exact revision, uncommitted work and where it is, next command or decision, evidence, devices held) in this file or the repository's `specs/progress.md`, then sets its row to `none` with the checkpoint link and the time (a row that is `none` has a checkpoint and nobody holds it; a quota stop is not that, see step 3).
2. **Taking over:** only from a row that reads `none` with a checkpoint (never from `awaiting owner`), or when the owner names the new writer in chat. The new writer reads this file and the latest commits, runs `node scripts/suite-status.mjs --devices`, checks the checkpoint against the checkout, then sets the row to its own provider and session label, the time from `date` and its base SHA, and continues the queue. If the checkpoint and the checkout disagree it stops and tells the owner. Until then it is read-only.
3. **Quota exhaustion (owner, 2026-12-14, D43):** a session that runs out of quota stops, writes its checkpoint here, and notifies the owner. Its row **keeps the session as holder** and its Since cell reads `awaiting owner (quota stop <time>)`: the row is never set to `none`, because that is an invitation for step 2. There is no automatic takeover: the owner names the next writer (then step 2 applies), or says to release the row.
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
- Device details (addresses, host names, what is installed where): `ks-suite-private/devices.md` (private). Who holds a device now: the Devices table above.
- **Owner gates pending:** none. Next: approval of StreamFlix and ks-utility releases after their DEV checks.
