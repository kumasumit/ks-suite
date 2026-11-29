---
type: Plan
title: Playback engine in ks-utility
description: "Draft, awaiting the owner's approval: one playback-engine module in ks-utility, which owns the engine from 2026-11-29, imported by JaiPlayer and Streamflix."
tags: [plan, playback, shared-code, ks-utility]
---

# Playback engine in ks-utility

**Status:** draft, awaiting the owner's approval of the whole plan (replaces the approved ks-media-utility plan, 2026-11-29). **Already approved by the owner, 2026-11-29, and in force now:** the module name `playback-engine` and the [ownership change](#ownership-from-2026-11-29). No app's pins or dependencies change until the migration, and today's [App modules](cross-repo.md#app-modules) rule applies to them. Revised by Claude Sonnet 5.5, 2026-11-29, from Claude Opus 5.5's plan.

## Why

- **Streamflix pulls a whole app to get a player.** Today `ks-streamflix` has all of `ks-jaiplayer` as a submodule (app, Play listing, build scripts) and uses two of its modules (`:shared:playback`, `:shared:ffmpeg`). Streamflix's build, licences and CI depend on another app's repository.
- **Release order is coupled.** A playback fix Streamflix needs waits for a JaiPlayer `playback-v*` tag, cut from JaiPlayer's repo and release rhythm.
- **One owner for the hard part.** Every playback fix (green screen, engine, load and speed optimization, stability, HDR, Dolby sound) goes to one engine, owned by the ks-utility session, with one benchmark record.
- **One shared repository.** [ks-utility](https://github.com/kumasumit/ks-utility) holds the shared code as modules; an app depends only on the modules it needs.

## Decisions

| # | Decision |
|---|---|
| D1 | ks-utility exports **one module, `playback-engine`** (`kotlin/playback-engine`, `com.ks:playback-engine`, packages `com.ks.utility.playbackengine`), imported by JaiPlayer and Streamflix (owner, 2026-11-29). The FFmpeg AC-3/E-AC-3 decoder is an internal part of it, not a module apps import. No new repository, session, pin or bump. |
| D2 | An app that does not depend on this module ships nothing from them (Media3, libVLC, FFmpeg) and **needs no change to its build**. |
| D3 | **Scope is the playback engine** (table below). Anything only one app needs stays in that app. |
| D4 | The public API is the **[playback contract](https://github.com/kumasumit/ks-jaiplayer/blob/playback-v1.0.0/specs/playback-contract.md)**, which keeps its own version number (now 1), separate from ks-utility's tags. |
| D5 | The module depends on no app repository, and on no other ks-utility code unless a later change needs it. |
| D6 | It first ships in a ks-utility release only after both apps pass a DEV retest on it ([open point](#open-point)). |
| D7 | Streamflix's server-side FFmpeg is **out of scope** for v1 (owner, 2026-11-29). |
| D8 | Engine benchmarks **move with the engine**, to ks-utility (owner, 2026-11-29). |
| D9 | The fourth session the owner allowed for the migration is **no longer needed**: the ks-utility session owns the engine. |

## Ownership from 2026-11-29

Owner's decision, in force now:

- **ks-utility owns the engine.** It brings the code over with its history onto its `dev`, untagged, and every engine fix is made there.
- **JaiPlayer's copy is frozen.** Its open engine work (such as the macOS HDR output) moves to ks-utility.
- **Streamflix stays on `playback-v1.0.0`** until phase 1 is released. Both apps switch after that, before phase 2, through a DEV retest and the owner's approval.
- **If the phase 1 test finds an engine bug,** ks-utility fixes it and Streamflix switches early, with the same retest and approval.

## Where a fix goes

| To `playback-engine` (ks-utility) | Stays in the app |
|---|---|
| Time to first frame, seek and buffering | App start-up, library and poster loading |
| Decoding, picture (such as a green screen), HDR, Dolby and audio output | The player screen, controls, PiP and notifications |
| Subtitles and audio tracks | Streamflix's server: transcoding, stream links, pairing |
| Memory, stability and crashes inside the engine | |
| Pinned HTTPS and the loopback proxy | |

**Hand-over:** an app session that sees a playback bug reproduces it. If the cause is in the engine, it hands it to ks-utility with the steps, device, file and logs ([handoff](working-method.md#handoffs)), and then tries the fix in a DEV build.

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

- In ks-utility's `kotlin/` build, beside today's `com.ks:utility`: the module `playback-engine` (the decoder inside it), plus `sample-host`, a minimal Android and desktop host that CI builds and runs.
- Today that build is one plain Kotlin/JVM project with no Android SDK. Gradle runs tasks only for the modules an app depends on, but it normally **configures** every module of an included build. So the build must be arranged (for example, the engine included only when the host asks) so that D2 holds: proven by building an app that does not use them, unchanged, before the first release.
- **Toolchain:** ks-utility's version catalog is the source of truth for Kotlin, Compose and Android Gradle plugin versions. An app using the engine matches it; the bump fails with an issue if not.
- **CI:** ks-utility runs the playback build and tests only when `kotlin/playback-engine` changes, or the catalog and Gradle build files they are built with.
- Licences: ks-utility holds the LGPL notices and the FFmpeg/libVLC build scripts. Each app bundles the binaries and ships the notices; ks-utility ships none.

## Versioning

- ks-utility's rules, unchanged: at most one tag a day (an urgent security fix excepted), never moved, changes collected on `dev`, apps moved by the existing [bump](cross-repo.md#moving-to-a-new-ks-utility-tag).
- **DEV first:** an app tries a playback change by pinning a ks-utility `dev` commit in a DEV build ([how](cross-repo.md#trying-ks-utility-changes-in-a-dev-build)).
- **A ks-utility release in which `playback-engine` changed needs the Pixel and TV checks (HDR, Dolby) before the owner approves it.** Emulators can't show either.

## Tests and benchmarks

- **In ks-utility:** unit tests (state machine, proxy, pins, capability report), the Android instrumented tests on an emulator, and desktop playback tests with small media fixtures it is free to redistribute (generated by FFmpeg in CI, never copied from real films).
- **Engine benchmarks** (start time, seek, Dolby/HDR paths) move with the engine and are recorded in ks-utility's `specs/benchmarks.*`. JaiPlayer keeps only whole-app measurements.
- **Real devices:** HDR and Dolby passthrough are checked on the Pixel and the TV (see [Versioning](#versioning)).

## Security

- The pinned-TLS rules, loopback-proxy rules (127.0.0.1 only, random port, 128-bit per-item secret, no logging of URLs or secrets) and their tests move as one section of the contract. A change to them is reviewed as a security change.
- No network calls of its own beyond the media the host opens: no analytics, no lookups, no update checks.

## Migration

Steps 1 to 3 start now, under the approved ownership change; steps 4 to 7 follow the timing below and need the whole plan's approval.

1. JaiPlayer freezes its copy and hands its open engine work to ks-utility, so nothing is half-moved.
2. ks-utility brings `shared/playback`, `shared/ffmpeg`, the libVLC script and the playback specs onto its `dev`, untagged, **with their git history** (filtered from a fresh clone; ks-jaiplayer's history is not rewritten), as one module, and makes it build there.
3. Rename the packages `com.ks.jaiplayer` → `com.ks.utility.playbackengine` in a commit of its own, with no other change, so the diff shows only names. Engine fixes follow.
4. JaiPlayer removes its modules; Streamflix drops the `ks-jaiplayer` submodule. Both depend on `playback-engine` at the same ks-utility `dev` commit, and each runs a DEV build.
5. One combined retest: Dolby 5.1, HDR, subtitles and audio tracks, resume, and pinned playback, on the Pixel, the TV and the Mac (Windows by CI).
6. After the owner's approval: ks-utility is released and tagged, both apps move to the tag, then each is released with its own approval.
7. Retire `playback-v*`: no new tags. `playback-v1.0.0` stays, so old releases still build.

**Rollback:** until step 6, both apps can return to `playback-v1.0.0` with one commit each (JaiPlayer restores its modules, Streamflix its submodule); fixes made in ks-utility since the move would be lost to them. No tag contains the engine before the retest passes.

**Done when:** both apps build playback only from ks-utility's `playback-engine`, neither has the other's repository as a dependency, the retest passed on real devices, a ks-utility tag contains the engine, an app that does not use it builds unchanged, and `ks-suite-check` enforces the rules.

## Sessions and order

- The ks-utility session owns the engine; JaiPlayer and Streamflix send it fixes by [hand-over](#where-a-fix-goes). The active group does not change.
- The ks-utility session also adds the path-filtered playback CI jobs and makes `ks-suite-check` fail an app that depends on another app's repository ([handoff](progress.md#open-handoffs)).

## Rule changes (ownership: now; dependencies: once ks-utility ships `playback-engine` and both apps are on it)

| Where | Change |
|---|---|
| `CLAUDE.md` | "Shared code lives only in `ks-utility`" stays, with a note on `playback-engine` and its ownership. |
| [cross-repo.md](cross-repo.md#app-modules) | "App modules" becomes: no app depends on another app's code; playback comes from ks-utility's `playback-engine`. |
| Private architecture | A new decision replacing the separate-repository one. |

## Timing

The code move and fixes in ks-utility start now. The apps switch **after Streamflix phase 1 is released**, before **phase 2** (desktop client players) starts, so phase 2 builds on the engine from day one. Streamflix's current DEV test is not touched unless it finds an engine bug.

## Costs and risks

| Cost or risk | Mitigation |
|---|---|
| A migration and a full retest of two apps | One combined cycle, renames only, rollback until tagged |
| Heavy Android and native build parts slow or break other apps | D2, proven before the first release; path-filtered CI |
| Until the switch, fixes reach no released app | Streamflix switches early on a phase 1 engine bug; see the [open point](#open-point) |
| A playback change makes a ks-utility tag that moves every app, and waits for device checks with other ks-utility changes | One tag a day; a failing playback check holds only changes not yet released, so keep unready playback work off `dev` |
| A change for one app breaks the other | Contract versioning, API checks in CI, a sample host, tests in both apps |
| The engine grows app logic | The scope table is the limit; one-app needs stay in that app |

## Open point

ks-utility releases from `dev`, so once the engine is there, the next ks-utility release would carry it before the retest (D6), and JaiPlayer, whose copy is frozen, could not release an engine fix before it switches. **Recommended:** a release may carry the module while no app depends on it, once an app without it is proven to build unchanged (D2); apps use it in production only after the retest and approval. An urgent JaiPlayer playback fix switches JaiPlayer early, as for Streamflix.

## Alternatives considered

- **Keep it in ks-jaiplayer, tagged `playback-v*`** (today): no migration, but Streamflix keeps depending on another app's repository and its release timing.
- **A separate library repository, `ks-media-utility`** (approved 2026-11-29, then replaced): isolates the heavy engine and gives it its own release pace, but adds a repository, session, pin, bump and rules for a pace two apps do not need.
