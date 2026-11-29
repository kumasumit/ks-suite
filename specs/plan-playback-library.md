---
type: Plan
title: ks-media-utility, the shared playback library
description: "Approved plan (2026-11-29): move the playback engine out of ks-jaiplayer into its own library repository, used by JaiPlayer and Streamflix."
tags: [plan, playback, shared-code, ks-media-utility]
---

# ks-media-utility, the shared playback library

**Status:** approved by the owner, 2026-11-29 (gate 1). Nothing is created, moved or re-pinned until the [migration starts](#timing); the new rules are in force from ks-media-utility `v1.0.0`. Written by Claude Opus 5.5 · medium effort, 2026-11-29, as an alternative to ks-suite's draft (4a463bb); approval recorded by Claude Sonnet 5.5.

## Why

- **Streamflix pulls a whole app to get a player.** Today `ks-streamflix` has all of `ks-jaiplayer` as a submodule (app, Play listing, build scripts) and uses two of its modules (`:shared:playback`, `:shared:ffmpeg`). Streamflix's build, licences and CI depend on another app's repository.
- **Release order is coupled.** A playback fix Streamflix needs waits for a JaiPlayer `playback-v*` tag, cut from JaiPlayer's repo and release rhythm.
- **One owner for the hard part.** Codec, Dolby, HDR, subtitle and pinned-TLS bugs get fixed once, by one session, with one benchmark record.

## Decisions

| # | Decision |
|---|---|
| D1 | Repository `kumasumit/ks-media-utility`, public, MIT for its own code. Maven group and packages `com.ks.mediautility`. |
| D2 | It is a **library**, like [ks-utility](https://github.com/kumasumit/ks-utility): no app platform folders, signing, language files, updater, store listing or releases. It ships no binaries. |
| D3 | **Scope is the playback engine** (table below). The broad name does not widen it: anything only one app needs stays in that app. |
| D4 | Its public API is the **[playback contract](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-contract.md)**, versioned. The library's tag and the contract version move together: MAJOR = breaking contract change. |
| D5 | It **does not depend on ks-utility** and no app repository. Apps depend on it, never on each other. |
| D6 | It starts at **v1.0.0** (the contract is already at version 1) and is tagged only after both apps pass a DEV retest on it. |
| D7 | Streamflix's server-side FFmpeg is **out of scope** for v1 (owner, 2026-11-29). |
| D8 | Engine benchmarks **move to the library** (owner, 2026-11-29). |
| D9 | A **fourth active session** is allowed, for the migration only (owner, 2026-11-29). |

## Scope

| In | Out (stays in the app) |
|---|---|
| `PlayerEngine` API: open, control, state, tracks, speeds | Screens, navigation, player controls UI, settings storage |
| Android: Media3/ExoPlayer, HLS, the FFmpeg AC-3/E-AC-3 decoder build | PiP, media notifications, background playback policy |
| Desktop: libVLC engine, the macOS video layer, the libVLC bundling script | Library, scanning, metadata, artwork |
| `VideoSurface` (Compose) | Streamflix server, pairing, devices, stream links |
| Dolby passthrough/decoding, HDR output, audio effects | **Streamflix's server-side FFmpeg** (encoder detection, transcoding): server work, not playback. Revisit if a second app needs it. |
| Pinned-HTTPS playback, the desktop loopback proxy | Translating error codes into en/hi text |
| Capability report, error codes | |
| The playback specs: [module](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-module.md), [contract](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-contract.md), [audio effects](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/audio-effects.md), [licences](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/licences.md) (playback part) | JaiPlayer's own benchmarks of the whole app |

## API stability

- The contract lists every public type. Anything else is `internal`, checked by Kotlin's binary-compatibility validator in CI, so an accidental API change fails the build.
- Deprecate before removing: a deprecated call keeps working for at least one MINOR release, and its removal is a MAJOR.
- A new `PlayerError` value is a MAJOR, as in contract version 1, because hosts match every value (owner, 2026-11-29). Any other host-visible change that breaks no host is a MINOR with a contract note. Both apps' bump tests must pass before the move.

## Repository and build

- Branches `dev` and `main`, its own `CLAUDE.md`, `specs/`, `progress.md` and graphify setup.
- `kotlin/` holds the Gradle build (Kotlin DSL, version catalog, JDK 17): modules `playback` and `ffmpeg`, plus `sample-host`, a minimal Android and desktop host that CI builds and runs.
- **Toolchain alignment:** Kotlin, Compose and Android Gradle plugin versions in its catalog are the source of truth. The bump workflow checks that each app's catalog matches, and fails the move with an issue if it doesn't.
- Licences: it holds the LGPL notices and the FFmpeg/libVLC build scripts. Each app bundles the binaries and ships the notices.

## Versioning and pins

- Tags `vMAJOR.MINOR.PATCH`, at most one a day (an urgent security fix excepted), never moved or deleted. Changes collect on `dev`.
- Apps pin it as a git submodule at `ks-media-utility/` with `includeBuild("ks-media-utility/kotlin")`, and never edit the copy.
- **DEV first:** a change lands on `dev` untagged. An app may pin that commit in a DEV build only. After the owner's test and approval of the library's release pull request, it is tagged and both apps move to the tag before their own production release.
- The bump workflow moves both apps' pins on each new tag (its own commit, tested, pushed to `dev`, never backwards, never a release by itself). Owner step: a dispatch token.

## Tests and benchmarks

- **In the library:** unit tests (state machine, proxy, pins, capability report), the Android instrumented tests on an emulator, and desktop playback tests with small media fixtures it is free to redistribute (generated by FFmpeg in CI, never copied from real films).
- **Engine benchmarks** (start time, seek, Dolby/HDR paths) move with the engine and are recorded in its `specs/benchmarks.*`. JaiPlayer keeps only whole-app measurements.
- **Real devices:** HDR and Dolby passthrough are checked on the Pixel and the TV for every MINOR. Emulators can't show either.

## Security

- The pinned-TLS rules, loopback-proxy rules (127.0.0.1 only, random port, 128-bit per-item secret, no logging of URLs or secrets) and their tests move as one section of the contract. A change to them is reviewed as a security change.
- No network calls of its own beyond the media the host opens: no analytics, no lookups, no update checks.

## Migration

1. Finish or pause in-flight module work in ks-jaiplayer (for example the macOS HDR output) so nothing is half-moved.
2. Create the repository and bring over `shared/playback`, `shared/ffmpeg`, the libVLC script and the four specs **with their git history** (filtered from a fresh clone; ks-jaiplayer's history is not rewritten).
3. Rename coordinates and packages `com.ks.jaiplayer` → `com.ks.mediautility` in one commit, with no other change, so the diff shows only names.
4. JaiPlayer: remove its modules and pin a library `dev` commit. Streamflix: remove the `ks-jaiplayer` submodule and pin the same commit. Each runs a DEV build.
5. One combined retest: Dolby 5.1, HDR, subtitles and audio tracks, resume, and pinned playback, on the Pixel, the TV and the Mac (Windows by CI).
6. After the owner's approval: tag `v1.0.0`, move both apps to the tag, then release each app with its own approval.
7. Retire `playback-v*`: no new tags. `playback-v1.0.0` stays, so old releases still build.

**Rollback:** until step 6, both apps can return to their `playback-v1.0.0` pin with one commit each. Nothing permanent (no tag) exists before the retest passes.

**Done when:** both apps build only from `ks-media-utility`, neither has the other's repository as a dependency, the retest passed on real devices, `v1.0.0` is tagged, and `ks-suite-check` enforces the new rules.

## Sessions and order

- A new session `ks-media-utility` (Sonnet 5.5 · medium) owns the repository. JaiPlayer and Streamflix ask it for changes by handoff.
- The ks-utility session teaches `ks-suite-check` to accept the `ks-media-utility/` submodule (newest tag in a release, a `dev` commit only in a DEV build) and to fail an app that depends on another app's repository. This must ship before either app releases on the library.
- The active group becomes ks-utility, ks-media-utility, ks-jaiplayer, ks-streamflix, for the migration only.

## Rule changes (recorded 2026-11-29, in force at v1.0.0)

| Where | Change |
|---|---|
| `CLAUDE.md` | Shared code: generic helpers in `ks-utility`, the playback engine in `ks-media-utility`, and no app depends on another app. Name `ks-media-utility` in the workspace description. |
| [cross-repo.md](cross-repo.md#app-modules) | "App modules" becomes "Shared libraries": pins, DEV pins and bumps for both libraries. The contract link points to `ks-media-utility`. |
| [conventions.md](conventions.md), [rule-architecture.md](rule-architecture.md), [working-method.md](working-method.md), [progress.md](progress.md) | Name the second library, its session, and its place in the order. |
| Private architecture | A new decision replacing the app-module one. |

## Timing

After **Streamflix phase 1 is released**, before **Streamflix phase 2** (desktop client players) starts, so phase 2 builds on the library from day one. Streamflix's current DEV test is not touched.

## Costs and risks

| Cost or risk | Mitigation |
|---|---|
| One more repository, CI, session and token | Library only: no releases, signing or updater |
| A migration and a full retest of two apps | One combined cycle, renames only, rollback until tagged |
| A change for one app breaks the other | Contract versioning, API checks in CI, a sample host, bump tests in both apps |
| Toolchain versions drift between three catalogues | The library's catalog leads; the bump fails on mismatch |
| The engine grows app logic | The scope table is the limit; one-app needs stay in that app |

## Alternatives considered

- **Keep it in ks-jaiplayer, tagged `playback-v*`** (today): no migration, but Streamflix keeps depending on another app's repository and its release timing.
- **Put it in ks-utility:** one library less, but Media3, libVLC and FFmpeg are far heavier than ks-utility's helpers, and every app would carry or exclude them.
