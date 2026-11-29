---
type: Plan
title: ks-playback, the shared playback engine
description: "Draft, awaiting the owner's approval: move the playback engine JaiPlayer and Streamflix share into its own library repository, ks-playback."
tags: [plan, playback, shared-code, ks-playback]
---

# ks-playback, the shared playback engine

**Status: draft, awaiting the owner's approval** (gate 1). Nothing is created, moved or re-pinned until then, and the current rules stay in force.

Goal: all playback logic in one library repository, `ks-playback`, set up like ks-utility and used by `ks-jaiplayer` and `ks-streamflix`.

## Name

**Not decided: the owner is choosing.** This plan uses `ks-playback` as the working name (packages `com.ks.playback`); the choice replaces it throughout, before approval.

| Option | Why |
|---|---|
| `ks-playback` (recommended) | Says exactly what is inside, matches the existing playback contract and module, and keeps photo and library code out |
| `ks-media-utility` | Mirrors `ks-utility` |
| `ks-media-helper` | A third choice |

## Scope

The playback engine only, as it is today in ks-jaiplayer's [playback module](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-module.md) and [playback contract](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-contract.md):

- Media3 on Android and Google TV, with the FFmpeg AC-3/E-AC-3 decoder; libVLC on macOS and Windows.
- Dolby audio and HDR handling, subtitles and audio tracks, audio effects, the video surface and the macOS video layer.
- Pinned-HTTPS playback, including the desktop loopback proxy (`127.0.0.1`, random port, per-item secret).
- The capability report and error codes.

Not in it: app screens, navigation, settings storage, plugins, library, server, pairing or device logic. JaiPlayer and Streamflix build these on top. The move adds no feature.

## Repository and build

- Public repository `kumasumit/ks-playback`, branches `dev` and `main`, with its own `CLAUDE.md`, `specs/` and graphify setup. The two playback specs move there; the contract's home is then `ks-playback`.
- Gradle build in `kotlin/` (modules `playback` and `ffmpeg`): Kotlin DSL, version catalog, JDK 17, Maven group `com.ks.playback`, packages `com.ks.playback.…`. The script that prepares the bundled desktop libVLC moves with it.
- It is a **library, not an app**: no platform folders, app signing secrets, language files, updater, landing-page card or releases. The apps keep those duties, including translating error codes.
- **It ships no binaries of its own.** FFmpeg is built from pinned source during the app's build; each desktop app bundles libVLC and carries the licence duties. `ks-playback` holds the LGPL notices and build scripts.
- **No dependency on ks-utility** (the module has none today). Shared CI may be used. A later code dependency needs its own decision.
- Kotlin, Compose and Android Gradle plugin versions must match in `ks-playback` and both apps; ks-playback's CI also builds a minimal host.

## Versioning and pins

- Tags `vMAJOR.MINOR.PATCH`, at most one a day (an urgent security fix excepted), never moved or deleted. MAJOR is a breaking change to the contract, MINOR an addition (while `1.x` and later), PATCH a fix.
- **DEV first:** a change lands on ks-playback's `dev` untagged; an app pins that commit in a DEV build only; after the owner's test and approval of ks-playback's release pull request, it is tagged and the apps move to the tag before their own production release. A branch pin never.
- Apps pin it as a git submodule at `ks-playback/` with `includeBuild("ks-playback/kotlin")`. The copy is never edited.
- A bump workflow moves the pins on each new tag, like [ks-utility's](cross-repo.md#moving-to-a-new-ks-utility-tag): its own commit, tested, pushed to `dev`, never backwards, never a release by itself. Owner step: a dispatch token for it.
- One session owns `ks-playback`; apps ask it for changes by [handoff](working-method.md#handoffs).

## Migration

1. Create `ks-playback`; bring over the module, the decoder, the libVLC script and the two specs **with their git history**, filtered from a fresh clone. ks-jaiplayer's history is not rewritten.
2. Rename coordinates and packages (`com.ks.jaiplayer` → `com.ks.playback`). Behaviour, calls and security rules stay as in contract version 1; only names change, so hosts update imports.
3. JaiPlayer and Streamflix pin a ks-playback `dev` commit, remove the old module or submodule, and each build a DEV build.
4. Retest on both apps: Dolby audio, HDR, subtitles and audio tracks, and pinned playback on the Pixel and the TV (real devices, not emulators for HDR); macOS by hand; Windows by CI, and by hand if possible.
5. After the owner's test and approval: tag `v1.0.0`, move both apps to the tag, then release each app only with its own approval.
6. Retire `playback-v*`: no new tags; `playback-v1.0.0` stays, so old releases still build.

`v1.0.0` is tagged after the retests, not before, so that no untested code gets a permanent tag.

## Rule changes (made on approval, in force when `v1.0.0` is tagged)

| Where | Change |
|---|---|
| `CLAUDE.md` | "Shared code lives only in `ks-utility`" becomes: generic code in `ks-utility`, the playback engine in `ks-playback`. Add `ks-playback` to the workspace description and say which app rules do not apply to it. |
| [Cross-repository relationships](cross-repo.md#app-modules) | "App modules" is replaced by a "Shared libraries" rule: no app depends on another app's code. Pins, DEV pins and the bump are described there; the contract link points to `ks-playback`. |
| [Shared conventions](conventions.md), [Rule architecture](rule-architecture.md), [Working method](working-method.md), [Progress](progress.md) | Name the second shared repository, its session and its place in the execution order; close the app-module handoff. |
| Private architecture | A new decision replacing the app-module one. |

**Task for the ks-utility session** (ks-suite does not edit ks-utility): `ks-suite-check` accepts a `ks-playback/` submodule pinned to its newest tag in a release (a `dev` commit only in a DEV build, never a branch), fails any dependency on another app's repository, and the bump workflow is made usable for `ks-playback`. This replaces the open app-module handoff. It must ship before an app releases with `ks-playback`.

## Timing

Start **after Streamflix phase 1 is released to production** and **before Streamflix phase 2** (the desktop client players). Streamflix's current DEV test and its `playback-v1.0.0` pin are not touched. Module changes in ks-jaiplayer (such as the planned macOS HDR output) should not run during the move: finish them first, or make them in `ks-playback` afterwards.

## Costs and risks

| Cost or risk | Mitigation |
|---|---|
| One more repository, CI, session and token to look after | Library only: no releases, signing or updater |
| Migration effort, and a retest of both apps on real devices | One consolidated cycle; no feature changes in it |
| A playback change now takes ks-playback, then each app | DEV commit pins let a change be tried before tagging |
| A change for one app breaks the other | Contract versioning; a minimal host build in CI; both apps move by tested bump |
| The three catalogues drift apart | Bump tests fail the move and open an issue |
| The engine grows app logic | The scope above is the limit; anything one app alone needs stays in that app |
