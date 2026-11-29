---
type: Specification
title: Suite architecture
description: The KS-Suite repositories and their owners, ks-utility as the pinned shared dependency, the JaiPlayer playback module, the platform folders, storage classes and the release flow, on one page.
tags: [architecture, repositories, dependencies, platforms, overview]
---

# Suite architecture

![KS-Suite architecture: ks-suite and ks-utility above the six Kotlin apps and two Tauri apps; the JaiPlayer playback module with its planned use by ks-streamflix; the platform folders of every app repository](architecture.png)

## Repositories and owners

- **`ks-suite`** (this repository): central architecture, governance, standards, dependency coordination and cross-repository decisions. No app code.
- **`ks-utility`**: generic shared code, the shared release workflows and `ks-suite-check`.
- **Eight apps**, each its own repository: six Kotlin apps (`ks-jaiplayer`, `ks-streamflix`, `ks-beam`, `ks-tv-launcher`, `ks-vault`, `ks-expense-manager`) and two Rust/Tauri desktop apps (`ks-download-manager`, `ks-forge`).

Each repository has one owning session ([Sessions and ownership](working-method.md#sessions-and-ownership)). Which apps are active: [Progress](progress.md).

## Dependencies

- **ks-utility** is the only shared code dependency, pinned to a version tag: a git submodule at `ks-utility/` for the Kotlin apps, git dependencies in `package.json` and `src-tauri/Cargo.toml` for the Tauri apps ([Cross-repository relationships](cross-repo.md#shared-code)).
- **JaiPlayer's playback module** (`com.ks.jaiplayer:playback`, in `ks-jaiplayer`'s `shared/`) is planned for use by `ks-streamflix` on the phone and Google TV, pinned by tag only. This is an open decision: the central rules do not yet allow an app-to-app code dependency ([Progress](progress.md#open-decisions-for-the-owner)).
- Apps otherwise link only through user-started intents ([Edge contracts](cross-repo.md#edge-contracts)).

## Platforms

Every app repository has the five platform folders and `shared/` for code used by two or more of its platforms ([Platform folders](platform-folders.md)); each platform build is tuned to its own OS.

## Storage and security

Each app is class A (sensitive), B (persistent) or C (basic), which sets its storage and security ([Architecture standards](architecture-standards.md#classification)).

## Releases

One cycle per approved specification, from `dev` to a verified production release ([Release cycle](release-cycle.md)).

## The diagram

`architecture.png` is rendered from `architecture.svg`, kept next to it. After editing the SVG, regenerate it on macOS, in `specs/`, with the built-in `sips`:

```bash
sips -s format png architecture.svg --out architecture.png
```
