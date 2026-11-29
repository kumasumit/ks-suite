---
type: Plan
title: Progress
description: The suite's checkpoint: the active group, open handoffs and decisions, where each app stands, owner steps pending, and shared changes waiting to be adopted.
tags: [plan, progress, tracker]
---

# Progress

Updated 2026-11-29. How it is kept: [Working method](working-method.md).

## Active group

`ks-utility`, `ks-jaiplayer` and `ks-streamflix` (owner's decision, 2026-11-28; [One development group at a time](working-method.md#one-development-group-at-a-time)).

Execution order (owner's decision, 2026-11-28):

1. `ks-utility`: only what JaiPlayer needs.
2. `ks-jaiplayer`: until the completion criteria in its [playback plan](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/plan-playback.md) are met and its stable release is verified.
3. `ks-streamflix`: **active again** (owner, 2026-11-29), in two phases, with the [standard workflow](working-method.md#autonomous-execution). **Phase 1, now:** server security, pairing, storage and transcoding fixes, with no JaiPlayer dependency. **Phase 2:** client playback on JaiPlayer's playback module and the macOS and Windows client players; the module tag it waited for (`playback-v1.0.0`) exists since 2026-11-29, and ks-streamflix has been told to move its pin from `be62c80` to it. JaiPlayer stays the priority. Pull request [kumasumit/ks-streamflix#1](https://github.com/kumasumit/ks-streamflix/pull/1) stays open.

**Playback migration** ([ks-media-utility plan](plan-playback-library.md), approved 2026-11-29): starts **after Streamflix phase 1's production release and before its phase 2**. Streamflix's current DEV test and `playback-v1.0.0` pin are not touched. No repository or session exists yet. For the migration only, the group is `ks-utility`, `ks-media-utility`, `ks-jaiplayer` and `ks-streamflix`; module changes in ks-jaiplayer (such as the macOS HDR output) are finished or paused first.

**Priority (owner, 2026-11-29):** the [standard workflow](working-method.md#autonomous-execution) applies to the current JaiPlayer cycle first: all remaining approved features, performance work and the secure reusable playback contract in one consolidated DEV candidate where practical. Done work is not restarted, no release is made per optimization, and ks-utility changes only where needed.

Claude Code sessions, one per repository ([Sessions and ownership](working-method.md#sessions-and-ownership)); checked 2026-11-28, no others open. Session ids change, so they are named by title.

| Repository | Session | Phase |
|---|---|---|
| `ks-suite` | KS-Suite main | Central governance only; idle unless needed. |
| `ks-utility` | ks-utility | v0.20.0 released 2026-11-29 (verified draft releases, production rehearsals). |
| `ks-jaiplayer` | KS JaiPlayer | [v1.13.0](https://github.com/kumasumit/ks-jaiplayer/releases/tag/v1.13.0) released 2026-11-29 with the owner's approval for all four platforms; the playback module is tagged `playback-v1.0.0`. |
| `ks-streamflix` | KS StreamFlix | v1.3.1 in production; `v1.4.0` not released (see [Apps](#apps)). Active: phase 1 (server security, pairing, storage, transcoding) built on `dev`, unreleased; phase 2's module tag now exists. |

**`ks-jaiplayer`** (active since 2026-11-27). [1.13.0](https://github.com/kumasumit/ks-jaiplayer/releases/tag/v1.13.0) and `playback-v1.0.0` are both on commit `1f2fb25`; the [playback contract](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-contract.md) covers pinned https (desktop through a loopback proxy), error codes, the capability report and versioning. Not verified: Windows by hand, pinned playback on a real Android device or behind a system proxy. Details: its [progress](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/progress.md).

HDR handling in `ks-jaiplayer`, the owner's note for its next session (2026-11-28; details: [macOS playback](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/plan-macos-playback.md), [playback plan](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/plan-playback.md)):

1. Release 1.12.0 ships HDR tone-mapped to SDR by the app's shader. HDR is not changed before that release.
2. Completion criterion 1 (HDR colour correct) stays open. To close it: a real HDR film; an HDR check with real content on the Pixel 11 and a real Google TV (installed over adb), confirming the device actually outputs HDR (emulators are not valid for this); true HDR on macOS checked on the owner's HDR TV over HDMI with HDR on, because the Mac's built-in screen is not an XDR display; Windows later.
3. After 1.12.0: macOS route A from the trial (`AVSampleBufferDisplayLayer`), approved by the owner in principle. First a DEV-only "Experimental video output" switch for the owner to judge on the HDR TV, then the full build from Claude Chat's specification. The current shader path stays as the fallback and for Windows.
4. Routine work on Sonnet Medium.

## Open handoffs

Fields: [Handoffs](working-method.md#handoffs).

| Source → target | Responsible session | Requirement | Acceptance | Blockers | Next action |
|---|---|---|---|---|---|
| `ks-suite` → `ks-utility` (2026-11-29; replaces the app-module handoff) | Claude Code, ks-utility | `ks-suite-check` and the bump workflow support the [ks-media-utility plan](plan-playback-library.md).<br>**Reason:** rules code can carry live in ks-utility ([Rule architecture](rule-architecture.md)); today the check knows only the ks-utility pin.<br>**Expected:** (1) the check accepts a `ks-media-utility/` submodule: its newest tag in a release, a `dev` commit only in a DEV build, a branch pin never; (2) it fails an app that depends on another app's repository (`.gitmodules`, Gradle `includeBuild`); (3) the bump workflow works for `ks-media-utility`: own commit, tested, never backwards, and an issue when an app's Kotlin, Compose or Android Gradle plugin versions differ from the library's.<br>**Transition:** until `ks-media-utility` `v1.0.0`, an app using ks-jaiplayer at a `playback-v*` tag (a commit only in a DEV build) still passes, so Streamflix phase 1 can be released. | A release with `ks-media-utility` on its newest tag passes; an older tag, commit or branch fails; a DEV build with a `dev` commit passes; after `v1.0.0` a dependency on another app fails, and before it a `playback-v*` pin passes; the bump is tested for both libraries. Tests cover each case. | none to start; testing needs the `ks-media-utility` repository | The ks-utility session plans it; it ships before either app releases on the library. |
| owner → `ks-download-manager` (2026-11-28) | Claude Code, ks-download-manager (paused; starts only on the owner's authorization) | On a YouTube video page in Chrome the extension shows a visible download button, as Internet Download Manager does.<br>**Reason and evidence:** the app's approved plan already includes a one-click best-quality YouTube download through the extension; the owner sees no button today.<br>**Expected:** a small floating "Download" button anchored to the video player (not in YouTube's button row, so layout changes do not hide it); on watch pages, also after moving between videos without a reload, in theatre and full-window modes; dismissible. One click sends the video to the desktop app at the best available quality; if the app is not running, the button says so. The same button on other sites with a video player; the image hover download on X stays as it is. English and Hindi text through ks-utility.<br>**Dependency:** the current ks-utility tag at the time of work. | First find and record why the button does not show (extension not loaded, outdated build, or page detection). Then it shows within 2 seconds on 5 different YouTube videos in a row without reloading, a click starts the download in the app, and a test covers page detection. | The app is paused. | Wait for the owner to make `ks-download-manager` active. |

## Open decisions for the owner

1. **The scope of StreamFlix's approved plan** (phases 1 and 2 above set the order).

## Apps

| App | Latest production | ks-utility | State |
|---|---|---|---|
| `ks-jaiplayer` | v1.13.0 (2026-11-29) | v0.20.0 | **active group** |
| `ks-beam` | v1.7.2 | v0.18.4 | paused |
| `ks-tv-launcher` | `google-tv-v0.12.4` | v0.18.4 | paused |
| `ks-vault` | `android-v1.4.6` | v0.18.4 | paused |
| `ks-expense-manager` | `android-v0.5.4` | v0.18.4 | paused |
| `ks-download-manager` | v0.4.1 | v0.18.4 | paused |
| `ks-forge` | v0.2.3 | v0.18.4 | paused |
| `ks-streamflix` | v1.3.1 | v0.20.0 on `dev` | **active group**; **v1.4.0 not released** |

The initial rollout on ks-utility v0.18.4 (no approval needed) finished for seven apps. StreamFlix's `v1.4.0` run stopped at "the tagged commit is not on `main`", so nothing was published. The tag stays (tags are never moved); releasing it needs `main` fast-forwarded to the tagged commit and the run re-run, or a new tag, and waits for the owner's decision now that StreamFlix is in the active group.

Paused apps' own to-dos (the DEV variant, clean PROD data, the approval wording in their docs) are in each app's notes and are picked up when the app becomes active.

## Owner steps pending

- **DEV keystore:** create it and add `DEV_KEYSTORE_BASE64`, `DEV_KEYSTORE_PASSWORD`, `DEV_KEY_ALIAS`, `DEV_KEY_PASSWORD` to each Kotlin app repository ([Release cycle](release-cycle.md#dev-and-prod-side-by-side)). Needed before that app's DEV builds can be signed.
- **Google Search Console:** the verification file is live; submit `sitemap.xml` ([Landing page](landing-page.md#search-engines)).

## Shared changes waiting to be adopted

| Change | Where | Adopted by |
|---|---|---|
| `SHA256SUMS`, ks-utility version and signing status in release notes, `environment: production` on publish, DEV build mode and DEV signing, `isDevBuild` | ks-utility v0.19.0 (tagged 2026-11-27 with the owner's approval; DEV mode not yet run in an app) | none yet; each app when active. To adopt: pass the four `DEV_*` secrets in its release caller, read `ksVariant`/`ksDevVersion` for the DEV IDs (Kotlin) or the `variant` output and `tauri.dev.conf.json` (Tauri), add the Tauri publish inputs `ks-utility` and `signing`, and have its `ks-utility-bump.yml` caller on `main` |

## Done (suite)

- ks-utility v0.19.0 released with the owner's approval.
- GitHub protection applied: `production` environment (owner as reviewer, release tags only) on every app; "Protect main" and "Protect release tags" rulesets on every app, ks-utility and ks-suite.
- Rules written: [Release cycle](release-cycle.md), [Architecture standards](architecture-standards.md), [Working method](working-method.md), [Rule architecture](rule-architecture.md).
- Landing page readable by search engines; all repositories under `kumasumit`, with descriptions and topics.
