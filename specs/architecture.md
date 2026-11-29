---
type: Specification
title: Suite architecture
description: The authoritative, living architecture of KS-Suite - every registered app, ks-utility, the JaiPlayer playback module, platforms, storage, security, build and release - with status labels, diagrams and the decision history.
tags: [architecture, repositories, dependencies, platforms, decisions, overview]
---

# Suite architecture

The one central architecture reference: read this instead of scanning the repositories. Details stay in each repository's own `specs/` and in the linked suite specs; this page links, it does not copy. Owned by the KS-Suite session ([Keeping it current](#keeping-it-current)). Inventory checked 2026-11-29 (and re-checked by `drift` the same day) against each repository's `dev` ([Recorded state](#recorded-state)).

**Status labels** used everywhere on this page:

| Label | Meaning |
|---|---|
| **built ✔** | implemented and verified (released, or checked on its platform) |
| **built, awaiting validation** | implemented on `dev` or in a DEV build, not yet accepted or released |
| **approved, planned** | decided by the owner, not built |
| **investigating** | being measured or researched, no decision |
| **deprecated** | still present, being replaced |
| **blocked** | cannot proceed until a named decision or input |

Related suite specs: [Architecture standards](architecture-standards.md) (how apps are built, storage and security classes), [Rule architecture](rule-architecture.md) (where each rule lives), [Cross-repository relationships](cross-repo.md) (edge contracts), [Platform folders](platform-folders.md), [Release cycle](release-cycle.md), [Working method](working-method.md), [Progress](progress.md) (who is active now).

## Ecosystem

The owner's view (2026-11-29), also rendered as `architecture.png` below.

```
                         KS-SUITE
              Architecture & Governance
                          │
                          ▼
                     KS-UTILITY
              Shared Reusable Components
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
      JaiPlayer       Streamflix      Other KS Apps
          │               │
          │       ┌───────┴────────┐
          │   Media Server     Media Client
          │   macOS/Windows    Android/TV/
          │                    macOS/Windows
          │                        │
          └── Playback Module ─────┘
              Versioned Dependency
```

The Playback Module link is the **approved direction, pending the central rule change** that allows an app-to-app code dependency by version tag only ([Decision D7](#decision-history)). Streamflix consumes JaiPlayer's playback module, never the JaiPlayer app.

![KS-Suite ecosystem: KS-SUITE governs KS-UTILITY; KS-UTILITY feeds JaiPlayer, Streamflix and the other apps; Streamflix has a media server and a media client; JaiPlayer's playback module is used by the media client](architecture.png)

<!-- png: architecture.png -->
```mermaid
%%{init: {"flowchart": {"wrappingWidth": 420, "nodeSpacing": 40, "rankSpacing": 50}, "themeVariables": {"fontSize": "17px"}}}%%
flowchart TD
  SUITE["<b>KS-SUITE</b><br/>Architecture &amp; Governance"]
  UTIL["<b>KS-UTILITY</b><br/>Shared Reusable Components<br/><i>pinned by version tag</i>"]
  JAI["<b>JaiPlayer</b><br/>media player<br/>Android · Google TV · macOS · Windows"]
  SF["<b>Streamflix</b><br/>home media streaming"]
  OTHER["<b>Other KS Apps</b><br/>Beam · TV Launcher · Vault<br/>Expense Manager<br/>Download Manager · Forge"]
  SRV["<b>Media Server</b><br/>macOS / Windows<br/><i>built ✔</i>"]
  CLI["<b>Media Client</b><br/>Android / TV / macOS / Windows<br/><i>Android, TV: built ✔</i><br/><i>macOS, Windows: approved, planned</i>"]
  PM["<b>Playback Module</b><br/>com.ks.jaiplayer:playback<br/><i>versioned dependency</i>"]

  SUITE -. "governance" .-> UTIL
  UTIL --> JAI
  UTIL --> SF
  UTIL --> OTHER
  SF --> SRV
  SF --> CLI
  JAI --> PM
  PM == "approved direction · pending central rule<br/>(by version tag only)" ==> CLI

  classDef gov fill:#f0f4f8,stroke:#627d98,color:#1f2933
  classDef shared fill:#e3f9e5,stroke:#2f8132,color:#1f2933
  classDef media fill:#fff8e1,stroke:#b7791f,color:#1f2933
  classDef app fill:#ffffff,stroke:#486581,color:#1f2933
  class SUITE gov
  class UTIL shared
  class JAI,SF,PM media
  class SRV,CLI,OTHER app
  linkStyle 0 stroke:#627d98,stroke-dasharray:6 4
  linkStyle 7 stroke:#b7791f,stroke-width:3px
```

Dotted lines are governance; solid lines are code or build dependencies; the thick line is the approved, not yet ruled, playback dependency.

## Apps

Every app in the registry (`site/apps.json`, built from each repository's `ks-suite.json`). State on 2026-11-29: `ks-jaiplayer` active; `ks-utility` only as JaiPlayer needs; `ks-streamflix` paused; the rest paused ([Progress](progress.md)). Each repository is owned by its own session ([Sessions and ownership](working-method.md#sessions-and-ownership)); "owner" below is that session.

| App | Purpose | Platforms | Stack and main components | Storage · security · class | Networking | Build and distribution |
|---|---|---|---|---|---|---|
| [`ks-jaiplayer`](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/index.md) | media player | Android, Google TV, macOS, Windows (beta) | Kotlin Multiplatform, Compose Multiplatform; Media3 on Android/TV, bundled libVLC 3 on desktop, FFmpeg AC-3/E-AC-3 decoder; modules `:shared:playback`, `:shared:ffmpeg`, `:shared`, per-platform apps | `java.util.prefs` settings and resume positions · nothing secret · C | plays local files and http(s)/HLS links | ks-utility `kotlin-app-release.yml`; APK, AAB (Play build type), DMG, MSI |
| [`ks-streamflix`](https://github.com/kumasumit/ks-streamflix/blob/dev/specs/index.md) | home media server with its own clients | server: macOS, Windows · clients: Android, Google TV, browser | Kotlin/JVM server (Ktor CIO, SQLDelight on SQLite, 10 plugins incl. transcode with bundled LGPL FFmpeg); Compose Multiplatform client `shared/client`; player on JaiPlayer's module (DEV) | SQLite library and watch progress · PBKDF2 passwords, session tokens, signed links; plain HTTP · B | HTTP `:8742` `/api/v1`, UDP discovery (port UNKNOWN here) | ks-utility `kotlin-app-release.yml`; DMG, MSI (server), phone and TV APKs |
| [`ks-beam`](https://github.com/kumasumit/ks-beam/blob/dev/specs/index.md) | DLNA/UPnP casting: phone and desktop send, TV receives | Android, Google TV, macOS, Windows | Kotlin Multiplatform, Compose Multiplatform; dependency-free casting core; Media3 on TV | preferences only · token file server · C | SSDP `239.255.255.250:1900`, UPnP AVTransport, local HTTP file server | ks-utility `kotlin-app-release.yml`; APKs, DMG, MSI |
| [`ks-tv-launcher`](https://github.com/kumasumit/ks-tv-launcher/blob/dev/specs/index.md) | ad-free TV launcher (as an app) with a subscription tracker | Google TV | Kotlin, Compose for TV, DataStore; baseline profile module | DataStore · not secret · B | launches apps by package intent; CSV share to Expense Manager | ks-utility `kotlin-app-release.yml` (TV only); APK |
| [`ks-vault`](https://github.com/kumasumit/ks-vault/blob/main/specs/index.md) | offline vault: notes, IDs, tickets | Android | Kotlin, Jetpack Compose, Room, SQLCipher, Biometric | Room encrypted with SQLCipher, key wrapped by Android Keystore; pattern/password (Argon2id or PBKDF2), lockout, `FLAG_SECURE`, encrypted `.ksvault` backups · A | none (checked by `checkReleaseNoNetwork`) | ks-utility `kotlin-app-release.yml`; APK, Google Play AAB |
| [`ks-expense-manager`](https://github.com/kumasumit/ks-expense-manager/blob/main/specs/index.md) | private offline expense tracker | Android | Kotlin, Compose Material 3, Room | Room, preferences, JSON backup and CSV export (not encrypted yet) · A | none (no INTERNET permission) | ks-utility `kotlin-app-release.yml`; APK, Google Play AAB |
| [`ks-download-manager`](https://github.com/kumasumit/ks-download-manager/blob/dev/specs/index.md) | download manager for images, audio and video | macOS, Windows (beta), Chrome extension | Rust, Tauri 2, React 19; engine crate; yt-dlp and ffmpeg sidecars; MV3 extension | `settings.json`, download history · C | HTTP(S) downloads (reqwest, rustls); native messaging with the extension | ks-utility `tauri-app-release-check.yml` + `tauri-app-release-publish.yml`; DMG, MSI, extension zip |
| [`ks-forge`](https://github.com/kumasumit/ks-forge/blob/dev/specs/index.md) | fast, private terminal | macOS (Apple silicon), Windows | Rust, Tauri 2, React 19, xterm.js (WebGL), portable-pty (ConPTY) | `settings.json`, `session.json` · C | update check only | ks-utility Tauri check + publish workflows; DMG, MSI |

Every app also uses ks-utility's updater, language files (English and Hindi) and `ks-suite-check`. Whether `ks-beam`, `ks-streamflix` and `ks-tv-launcher` ship on Google Play: UNKNOWN (no Play build type in their release callers).

## App and repository relationships

```mermaid
flowchart LR
  SUITE["ks-suite<br/>specs · governance"]
  UTIL["ks-utility"]
  subgraph K["Kotlin apps · git submodule ks-utility/"]
    JAI[ks-jaiplayer]
    SF[ks-streamflix]
    BEAM[ks-beam]
    TVL[ks-tv-launcher]
    VAULT[ks-vault]
    EXP[ks-expense-manager]
  end
  subgraph T["Tauri apps · git dependency"]
    DM[ks-download-manager]
    FORGE[ks-forge]
  end
  SUITE -. "rules · progress · handoffs" .-> UTIL
  SUITE -. governs .-> K
  SUITE -. governs .-> T
  UTIL -- "tag pin" --> K
  UTIL -- "tag pin" --> T
  TVL -- "launch intent" --> SF
  TVL -- "launch intent" --> JAI
  TVL -. "CSV share, user-started" .-> EXP
  SF -- "playback module (DEV, commit pin)" --> JAI
  SF -. "ACTION_VIEW hand-off · deprecated" .-> JAI
```

Runtime and intent links and their contracts: [Edge contracts](cross-repo.md#edge-contracts). `ks-vault` and `ks-download-manager` link to no other app.

## ks-utility components

```mermaid
flowchart TB
  subgraph KT["kotlin/ · com.ks:utility (JVM)"]
    K1[appupdate: AppUpdate, DesktopInstaller]
    K2[lang: Catalog, LanguageRules, Translator]
  end
  subgraph TS["typescript/"]
    T1[appUpdate, format, lang]
    T2["tools: suite-check, lang, release-version,<br/>release-verify, release-seal"]
  end
  subgraph RS["rust/ · crate ks-utility, no dependencies"]
    R1["app_update, sha256, ranges, content_range,<br/>http_date, media_type, token_bucket, backoff, ..."]
  end
  subgraph WF[".github/workflows (called at @main)"]
    W1[kotlin-app-release]
    W2[tauri-app-release-check / -publish]
    W3[ks-utility-bump · notify-apps]
  end
  L["lang/common · hindi-terms.json"]
  KAPPS[Kotlin apps] --> KT
  TAPPS[Tauri apps] --> TS
  TAPPS --> RS
  KAPPS --> WF
  TAPPS --> WF
  KT --> L
  TS --> L
```

Status: v0.20.0 (draft, verify, publish; production rehearsals) **built ✔**, tagged 2026-11-29 after release pull request [kumasumit/ks-utility#1](https://github.com/kumasumit/ks-utility/pull/1); no app has moved to it yet, so its first real release is still to come. Spec: [ks-utility specs](https://github.com/kumasumit/ks-utility/blob/dev/specs/index.md).

## Cross-repository dependencies

| From → to | How | Pin | Status |
|---|---|---|---|
| every Kotlin app → ks-utility | submodule `ks-utility/`, `includeBuild("ks-utility/kotlin")` | version tag; a `dev` commit only in a DEV build | **built ✔** |
| Tauri apps → ks-utility | git dependency in `Cargo.toml` (and `package.json` where used) | version tag | **built ✔** |
| every app → ks-utility workflows | `uses: …@main` | `@main` (`@dev` only in a DEV build or rehearsal) | **built ✔** |
| `ks-streamflix` client → `ks-jaiplayer` `:shared:playback`, `:shared:ffmpeg` | submodule `ks-jaiplayer/`, `includeBuild` | commit `be62c80` on JaiPlayer's `dev`; no `playback-v*` tag yet | **built, awaiting validation** (DEV 1.5.0); production use **blocked** until the central rule (D7) and a tag exist |
| JaiPlayer playback contract | [Playback contract](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/playback-contract.md) (pinned https, error codes, capability report) | — | **built, awaiting validation** (JaiPlayer `dev` `14d4690`, release 1.13 plan) |

```mermaid
flowchart LR
  subgraph now["Current (dev)"]
    A1[ks-streamflix client] -- "submodule, commit be62c80" --> B1[ks-jaiplayer :shared:playback]
  end
  subgraph target["Target (approved)"]
    A2[ks-streamflix client] == "playback-vX.Y.Z tag only" ==> B2[ks-jaiplayer :shared:playback]
    B2 -. "contract" .-> C2[playback-contract.md]
  end
```

## Per-platform architecture

```mermaid
flowchart TB
  subgraph AND["Android phone"]
    A_J["JaiPlayer · Media3"]
    A_S["Streamflix client · JaiPlayer module"]
    A_B[Beam sender]
    A_V["Vault · Room + SQLCipher"]
    A_E["Expense Manager · Room"]
  end
  subgraph GTV["Google TV"]
    G_J["JaiPlayer · Media3"]
    G_S["Streamflix client · JaiPlayer module"]
    G_B["Beam receiver · Media3"]
    G_L["TV Launcher · DataStore"]
  end
  subgraph MAC["macOS"]
    M_J["JaiPlayer · libVLC"]
    M_S["Streamflix server · Ktor + SQLite"]
    M_B[Beam sender]
    M_D[Download Manager · Tauri]
    M_F[Forge · Tauri]
  end
  subgraph WIN["Windows"]
    W_J["JaiPlayer · libVLC (beta)"]
    W_S["Streamflix server · Ktor + SQLite"]
    W_B[Beam sender]
    W_D["Download Manager · Tauri (beta)"]
    W_F[Forge · Tauri]
  end
  subgraph CHR["Chrome"]
    C_D[Download Manager extension]
  end
  IOS["iOS: no app targets it (folder exists in every repo)"]
```

Every app repository has `tv/google-tv/`, `desktop/mac/`, `desktop/windows/`, `mobile/android/`, `mobile/ios/` and `shared/` for code used by two or more of its platforms; each platform build is tuned to its own OS ([Platform folders](platform-folders.md)). Streamflix desktop clients with their own player: **approved, planned** (today the desktop app is the server and browses its own library). JaiPlayer macOS output through `AVSampleBufferDisplayLayer` (route A): **approved, planned** after 1.12.0, behind a DEV-only switch first ([Progress](progress.md)).

## Storage and security

```mermaid
flowchart LR
  A["Class A · sensitive<br/>SQLite encrypted, key in OS secure storage,<br/>lock, encrypted backups"]
  B["Class B · persistent<br/>SQLite or light store, migrations, backups"]
  C["Class C · basic<br/>preferences or simple files"]
  A --- VAULT["ks-vault ✔ encrypted"]
  A --- EXP["ks-expense-manager · not yet encrypted (gap)"]
  B --- SF["ks-streamflix · no backups yet (gap)"]
  B --- TVL[ks-tv-launcher]
  C --- JAI[ks-jaiplayer]
  C --- BEAM[ks-beam]
  C --- DM[ks-download-manager]
  C --- FORGE[ks-forge]
```

The rules per class: [Architecture standards](architecture-standards.md#classification). Streamflix's security target (server identity, TLS with a pinned certificate, QR/PIN pairing, device revocation, setup on the server computer only) is **approved, planned**; today it is plain HTTP for a trusted home network.

## Streamflix: current and target

| Part | Current | Target | Status |
|---|---|---|---|
| Server | Kotlin/JVM, Ktor CIO, SQLDelight/SQLite, plugins, bundled LGPL FFmpeg transcode; macOS and Windows apps (menu bar, tray) | same core, plus a trust layer and optional remote access | server **built ✔** (v1.3.1); trust layer **approved, planned** |
| Phone and TV client | own player on JaiPlayer's module, commit pin | same, pinned to a `playback-v*` tag | **built, awaiting validation** (DEV 1.5.0) |
| Desktop client | none: the desktop app browses its own server, hands off to the JaiPlayer app or the browser | separate client install on the module's libVLC engine, any paired server | **approved, planned** |
| Browser | server-rendered pages, native `<video>`, HLS | optional remote HTTPS | **built ✔** |
| Hand-off to the JaiPlayer app | `ACTION_VIEW` | not the default | **deprecated** |
| Transport and trust | plain HTTP `:8742`, password sign-in, 6-hour signed links | TLS on the server's own key, pairing, per-device credentials, revocation | **approved, planned** |
| Backups | none | class B backups | **approved, planned** |

```mermaid
flowchart LR
  subgraph cur["Current"]
    S1["Server (macOS/Windows)<br/>HTTP :8742"] --> P1["Phone/TV client<br/>JaiPlayer module (DEV)"]
    S1 --> W1[Browser]
    S1 --> D1["Desktop app = server window<br/>→ JaiPlayer app or browser"]
  end
  subgraph tgt["Target (approved)"]
    S2["Server + trust layer<br/>TLS · pairing · revocation"] --> P2["Phone/TV client<br/>module by tag"]
    S2 --> D2["Desktop client<br/>module (libVLC)"]
    S2 --> W2["Browser · optional remote HTTPS"]
  end
```

Source: the owner-approved Streamflix review (2026-11-29) and [ks-streamflix's specs](https://github.com/kumasumit/ks-streamflix/blob/dev/specs/index.md). Streamflix is paused until JaiPlayer is stable and the owner authorizes it.

## Build and release

```mermaid
flowchart LR
  SPEC[approved spec] --> DEV["work on dev<br/>tests · reviews"]
  DEV --> ARCH["architecture change?<br/>repo docs → handoff to ks-suite"]
  ARCH --> CAND["DEV builds of affected platforms<br/>(ks-utility workflow, manual run)"]
  CAND --> TEST[owner's manual test]
  TEST --> OK[owner approves exact commit]
  OK --> FF[fast-forward main · tag]
  FF --> DRAFT["draft · verify files<br/>(ks-utility v0.20.0+)"]
  DRAFT --> PUB["publish · PROD verification"]
  PUB --> FINAL[final architecture status update]
```

The full rules: [Release cycle](release-cycle.md). Signing and checksums: [Signing and checksums](release-cycle.md#signing-and-checksums).

## Decision history

Existing records are linked, not copied. Status uses the labels above.

| ID | Date | Repos | Before → after | Reason · trade-off | Status | Reference |
|---|---|---|---|---|---|---|
| D1 | 2026-11-27 | all | rules described in prose in every repo → rules code can carry live in ks-utility and `ks-suite-check` | one home per rule; apps get rules by moving a pin | built ✔ | [Rule architecture](rule-architecture.md) |
| D2 | 2026-11-27 | all, ks-utility | pins moved before each release → tag pins moved the same day by a bump workflow; shared workflows at `@main` | no drift; costs a daily tag limit | built ✔ | [Moving to a new ks-utility tag](cross-repo.md#moving-to-a-new-ks-utility-tag) |
| D3 | 2026-11-27 | all | one install → DEV and PROD side by side, separate IDs, data and signing | safe manual testing; one more identity per platform | built ✔ (ks-utility v0.19.0; adopted per app when active) | [DEV and PROD side by side](release-cycle.md#dev-and-prod-side-by-side) |
| D4 | 2026-11-27 | all | uniform storage and security → classes A, B, C per app | proportionate effort; gaps listed per app | built ✔ (rule); app gaps open | [Architecture standards](architecture-standards.md) |
| D5 | 2026-11-25 | all | one version for all platforms → platform tags per platform | each platform releases on its own | built ✔ | [Versioning and signing](versioning-signing.md) |
| D6 | 2026-11-28 | ks-utility, apps | ks-utility tagged then tried → tried from `dev` in an app's DEV build first | real-app test before a tag | built ✔ | [Trying ks-utility changes](cross-repo.md#trying-ks-utility-changes-in-a-dev-build) |
| D7 | 2026-11-29 | ks-streamflix, ks-jaiplayer, ks-suite | Streamflix hands off to the JaiPlayer app → its client plays through JaiPlayer's playback module, by tag only | one engine, no duplicate player; first app-to-app code dependency, needs a central rule and a tag | built, awaiting validation (DEV 1.5.0); rule change **blocked** on the owner's proposal | [ks-streamflix playback engine](https://github.com/kumasumit/ks-streamflix/blob/dev/specs/playback-engine.md), [Progress](progress.md#open-decisions-for-the-owner) |
| D8 | 2026-11-29 | ks-jaiplayer | — → a versioned playback contract (pinned https, error codes, capability report) | hosts depend only on a written API | built, awaiting validation (`14d4690`) | [Playback contract](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/playback-contract.md) |
| D9 | 2026-11-29 | all, ks-utility | release published directly (1.12.0 shipped reporting a DEV version) → draft, verify the exact files, publish without rebuild | a wrong file cannot go public; one more job per release | built ✔ in ks-utility v0.20.0; awaiting its first app release | [Draft, verify, publish](release-cycle.md#draft-verify-publish) |
| D10 | 2026-11-29 | all | approval per feature → two owner gates, one cycle per approved spec, autonomous work between | fewer interruptions; needs strong automated gates | built ✔ (rule) | [Release cycle](release-cycle.md#dev-test-approval-production), [Autonomous execution](working-method.md#autonomous-execution) |
| D11 | 2026-11-28 | ks-jaiplayer | HDR tone-mapped in the app's shader on macOS → `AVSampleBufferDisplayLayer` (route A), shader path kept as fallback and for Windows | true HDR on HDR displays | approved, planned (after 1.12.0) | [Progress](progress.md), [macOS playback](https://github.com/kumasumit/ks-jaiplayer/blob/dev/specs/plan-macos-playback.md) |

## Recorded state

What this page was last checked against (each app's newest published GitHub release; ks-utility's newest tag; the ks-utility pin and the commit on `dev`). `node scripts/architecture.mjs drift` compares it with the repositories.

| Repo | Latest release | ks-utility pin on dev | Recorded dev commit | Notes |
|---|---|---|---|---|
| `ks-jaiplayer` | `v1.12.1` | `v0.19.0` | `a550ba8` | release caller back at `@main` |
| `ks-streamflix` | `v1.3.1` | `v0.19.0` | `a07c912` | tag `v1.4.0` never published; JaiPlayer pin `be62c80` |
| `ks-beam` | `v1.7.2` | `v0.19.0` | `0bf0876` | |
| `ks-tv-launcher` | `google-tv-v0.12.4` | `v0.19.0` | `00c5270` | |
| `ks-vault` | `android-v1.4.6` | `v0.19.0` | `3573eb3` | |
| `ks-expense-manager` | `android-v0.5.4` | `v0.19.0` | `380efd1` | |
| `ks-download-manager` | `v0.4.1` | `v0.18.4` | `7e51af5` | behind the newest tag |
| `ks-forge` | `v0.2.3` | `v0.19.0` | `67fcf56` | |
| `ks-utility` | `v0.20.0` | — | `d735e0a` | tagged 2026-11-29; apps still pin v0.19.0 or older |

## Keeping it current

- **Owner of this page:** the KS-Suite session. App sessions own their detailed docs; nobody edits another repository ([Sessions and ownership](working-method.md#sessions-and-ownership)).
- **When:** an app session sends a short architecture handoff when an approved change affects architecture, stack, shared dependencies, cross-repo interfaces, platforms, storage, security, authentication, networking, playback engines or build and release ([Release cycle](release-cycle.md#dev-test-approval-production)). Updated per release, never in batches; something is shown as released only with release evidence.
- **How:** edit the text and the Mermaid blocks here (the only source of every diagram), then `npm ci` once in `scripts/` and `node scripts/architecture.mjs render` (re-renders `architecture.png` only when the main block changed) and `check`. `drift` lists what changed in the repositories since the [Recorded state](#recorded-state); it flags, it never decides.
- **CI:** `.github/workflows/architecture.yml` runs `check` when this page, the PNG, `site/apps.json` or the script changes, and `drift` once a week; a drift report opens no issue and changes nothing.

## Open gaps and inconsistencies

- D7: the central rule allowing Streamflix to depend on JaiPlayer's module is not written; there is no `playback-v*` tag.
- `ks-streamflix`'s own progress says it was authorized on 2026-11-29; [Progress](progress.md) records it paused (conflict open).
- `ks-download-manager` pins ks-utility v0.18.4 on `dev`; its bump caller is not on `main` yet.
- `ks-streamflix` README and parts of its specs still describe Room, Hilt and the JDK HTTP server (its session's docs).
- Several paused apps' `CLAUDE.md` still state "release, no waiting" (their sessions, when active).
- Google Play distribution of Beam, Streamflix and TV Launcher; Streamflix's discovery port: UNKNOWN here.
- Expense Manager (class A) is not encrypted yet; Streamflix (class B) has no backups yet.
