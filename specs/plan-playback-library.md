---
type: Plan
title: Playback modules in ks-utility
description: "Draft, awaiting the owner's approval: move the playback engine out of ks-jaiplayer into two modules of ks-utility, used by JaiPlayer and Streamflix."
tags: [plan, playback, shared-code, ks-utility]
---

# Playback modules in ks-utility

**Status:** draft, awaiting the owner's approval (replaces the approved ks-media-utility plan, 2026-11-29). Nothing is moved or re-pinned until the owner approves, and today's [App modules](cross-repo.md#app-modules) rule applies. Revised by Claude Sonnet 5.5, 2026-11-29, from Claude Opus 5.5's plan.

## Why

- **Streamflix pulls a whole app to get a player.** Today `ks-streamflix` has all of `ks-jaiplayer` as a submodule (app, Play listing, build scripts) and uses two of its modules (`:shared:playback`, `:shared:ffmpeg`). Streamflix's build, licences and CI depend on another app's repository.
- **Release order is coupled.** A playback fix Streamflix needs waits for a JaiPlayer `playback-v*` tag, cut from JaiPlayer's repo and release rhythm.
- **One owner for the hard part.** Codec, Dolby, HDR, subtitle and pinned-TLS bugs get fixed once, by the ks-utility session, with one benchmark record.
- **One shared repository.** [ks-utility](https://github.com/kumasumit/ks-utility) holds the shared code as modules; an app depends only on the modules it needs.

## Decisions

| # | Decision |
|---|---|
| D1 | The engine moves to ks-utility as `kotlin/playback` and `kotlin/ffmpeg`: Maven group `com.ks` as today (`com.ks:playback`, `com.ks:ffmpeg`), packages `com.ks.utility.playback` and `com.ks.utility.ffmpeg`. No new repository, session, pin or bump. |
| D2 | An app that does not depend on these modules ships nothing from them (Media3, libVLC, FFmpeg) and **needs no change to its build**. |
| D3 | **Scope is the playback engine** (table below). Anything only one app needs stays in that app. |
| D4 | The public API is the **[playback contract](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-contract.md)**, which keeps its own version number (now 1), separate from ks-utility's tags. |
| D5 | The two modules depend on no app repository, and on no other ks-utility code unless a later change needs it. |
| D6 | They first ship in a ks-utility release only after both apps pass a DEV retest on them. |
| D7 | Streamflix's server-side FFmpeg is **out of scope** for v1 (owner, 2026-11-29). |
| D8 | Engine benchmarks **move with the engine**, to ks-utility (owner, 2026-11-29). |
| D9 | The fourth session the owner allowed for the migration is **no longer needed**: the ks-utility session owns the modules. |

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
- Deprecate before removing: a deprecated call keeps working for at least one ks-utility release that raises MINOR, and its removal is a breaking change.
- A new `PlayerError` value is a **breaking (MAJOR) contract change**, because hosts match every value (owner, 2026-11-29). A breaking change raises the contract's version and is named in the release; ks-utility's own tag follows its [versioning rule](cross-repo.md#moving-to-a-new-ks-utility-tag) (MINOR while `0.x`). Any other host-visible change that breaks no host gets a contract note. Both apps' tests must pass before they move.

## Repository and build

- In ks-utility's `kotlin/` build, beside today's `com.ks:utility`: modules `playback` and `ffmpeg`, plus `sample-host`, a minimal Android and desktop host that CI builds and runs.
- Today that build is one plain Kotlin/JVM project with no Android SDK. Gradle runs tasks only for the modules an app depends on, but it normally **configures** every module of an included build. So the build must be arranged (for example, the playback modules included only when the host asks) so that D2 holds: proven by building an app that does not use them, unchanged, before the first release.
- **Toolchain:** ks-utility's version catalog is the source of truth for Kotlin, Compose and Android Gradle plugin versions. An app using the modules matches it; the bump fails with an issue if not.
- **CI:** ks-utility runs the playback build and tests only when `kotlin/playback` or `kotlin/ffmpeg` changes, or the catalog and Gradle build files they are built with.
- Licences: ks-utility holds the LGPL notices and the FFmpeg/libVLC build scripts. Each app bundles the binaries and ships the notices; ks-utility ships none.

## Versioning

- ks-utility's rules, unchanged: at most one tag a day (an urgent security fix excepted), never moved, changes collected on `dev`, apps moved by the existing [bump](cross-repo.md#moving-to-a-new-ks-utility-tag).
- **DEV first:** an app tries a playback change by pinning a ks-utility `dev` commit in a DEV build ([how](cross-repo.md#trying-ks-utility-changes-in-a-dev-build)).
- **A ks-utility release whose playback modules changed needs the Pixel and TV checks (HDR, Dolby) before the owner approves it.** Emulators can't show either.

## Tests and benchmarks

- **In ks-utility:** unit tests (state machine, proxy, pins, capability report), the Android instrumented tests on an emulator, and desktop playback tests with small media fixtures it is free to redistribute (generated by FFmpeg in CI, never copied from real films).
- **Engine benchmarks** (start time, seek, Dolby/HDR paths) move with the engine and are recorded in ks-utility's `specs/benchmarks.*`. JaiPlayer keeps only whole-app measurements.
- **Real devices:** HDR and Dolby passthrough are checked on the Pixel and the TV (see [Versioning](#versioning)).

## Security

- The pinned-TLS rules, loopback-proxy rules (127.0.0.1 only, random port, 128-bit per-item secret, no logging of URLs or secrets) and their tests move as one section of the contract. A change to them is reviewed as a security change.
- No network calls of its own beyond the media the host opens: no analytics, no lookups, no update checks.

## Migration

1. Finish or pause in-flight module work in ks-jaiplayer (for example the macOS HDR output) so nothing is half-moved.
2. Bring `shared/playback`, `shared/ffmpeg`, the libVLC script and the playback specs into ks-utility's `dev` **with their git history** (filtered from a fresh clone; ks-jaiplayer's history is not rewritten), and make them build there.
3. Rename the packages `com.ks.jaiplayer` → `com.ks.utility` in a commit of its own, with no other change, so the diff shows only names.
4. JaiPlayer removes its modules; Streamflix drops the `ks-jaiplayer` submodule. Both depend on the ks-utility modules at the same ks-utility `dev` commit, and each runs a DEV build.
5. One combined retest: Dolby 5.1, HDR, subtitles and audio tracks, resume, and pinned playback, on the Pixel, the TV and the Mac (Windows by CI).
6. After the owner's approval: ks-utility is released and tagged, both apps move to the tag, then each is released with its own approval.
7. Retire `playback-v*`: no new tags. `playback-v1.0.0` stays, so old releases still build.

**Rollback:** until step 6, both apps can return to `playback-v1.0.0` with one commit each (JaiPlayer restores its modules, Streamflix its submodule), and the modules can be removed from ks-utility's `dev`. No tag contains them before the retest passes.

**Done when:** both apps build playback only from ks-utility's modules, neither has the other's repository as a dependency, the retest passed on real devices, a ks-utility tag contains the modules, an app that does not use them builds unchanged, and `ks-suite-check` enforces the rules.

## Sessions and order

- The ks-utility session owns the modules; JaiPlayer and Streamflix ask it for changes by [handoff](working-method.md#handoffs). The active group does not change.
- The ks-utility session also adds the path-filtered playback CI jobs and makes `ks-suite-check` fail an app that depends on another app's repository ([handoff](progress.md#open-handoffs)).

## Rule changes (in force once ks-utility ships the playback modules and both apps are on them)

| Where | Change |
|---|---|
| `CLAUDE.md` | "Shared code lives only in `ks-utility`" stays, with a note on the playback modules. |
| [cross-repo.md](cross-repo.md#app-modules) | "App modules" becomes: no app depends on another app's code; playback comes from ks-utility's modules. |
| Private architecture | A new decision replacing the separate-repository one. |

## Timing

After **Streamflix phase 1 is released**, before **Streamflix phase 2** (desktop client players) starts, so phase 2 builds on the modules from day one. Streamflix's current DEV test is not touched.

## Costs and risks

| Cost or risk | Mitigation |
|---|---|
| A migration and a full retest of two apps | One combined cycle, renames only, rollback until tagged |
| Heavy Android and native build parts slow or break other apps | D2, proven before the first release; path-filtered CI |
| A playback change makes a ks-utility tag that moves every app, and waits for device checks with other ks-utility changes | One tag a day; a failing playback check holds only changes not yet released, so keep unready playback work off `dev` |
| A change for one app breaks the other | Contract versioning, API checks in CI, a sample host, tests in both apps |
| The engine grows app logic | The scope table is the limit; one-app needs stay in that app |

## Alternatives considered

- **Keep it in ks-jaiplayer, tagged `playback-v*`** (today): no migration, but Streamflix keeps depending on another app's repository and its release timing.
- **A separate library repository, `ks-media-utility`** (approved 2026-11-29, then replaced): isolates the heavy engine and gives it its own release pace, but adds a repository, session, pin, bump and rules for a pace two apps do not need.
