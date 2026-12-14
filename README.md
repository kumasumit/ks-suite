# KS-Suite

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Kotlin](https://img.shields.io/badge/Kotlin-Android%20%26%20TV%20apps-7F52FF?logo=kotlin&logoColor=white)](https://kotlinlang.org/) [![Rust](https://img.shields.io/badge/Rust%20%2B%20Tauri-desktop-DEA584?logo=rust&logoColor=white)](https://www.rust-lang.org/) ![No tracking](https://img.shields.io/badge/Ads%20%26%20tracking-none-success)

**KS-Suite** is a collection of free, open-source, privacy-first apps for Android, Google TV, macOS, and Windows. Get an ad-free TV launcher, media player, home media server, casting tools, offline vault, expense tracker, download manager, archive extractor, and terminal—with no ads and no tracking.

> **[Browse and download all KS-Suite apps](https://kumasumit.github.io/ks-suite/)** — latest releases, in English and Hindi.

## Apps

| App | Description | Platforms | Links |
|---|---|---|---|
| **KS TV Launcher** (`ks-tv-launcher`) | Ad-free Google TV launcher with a glass-style interface, live weather, and streaming subscription renewal reminders. | Google TV | [Repository](https://github.com/kumasumit/ks-tv-launcher) · [Releases](https://github.com/kumasumit/ks-tv-launcher/releases) |
| **KS Download Manager** (`ks-download-manager`) | Free desktop download manager for images, audio, and video, with downloads advertised as up to 20× faster. | macOS · Windows · Chrome | [Repository](https://github.com/kumasumit/ks-download-manager) · [Releases](https://github.com/kumasumit/ks-download-manager/releases) |
| **KS Forge** (`ks-forge`) | Fast, private terminal for macOS and Windows with tabs, split panes, themes, and profiles. | macOS · Windows | [Repository](https://github.com/kumasumit/ks-forge) · [Releases](https://github.com/kumasumit/ks-forge/releases) |
| **KS ZipExtractor** (`ks-zipextractor`) | Free, offline archive tool to open, test, extract, and create ZIP, RAR, 7z, and TAR archives, with protection against unsafe paths and zip bombs. | macOS · Windows (Beta) | [Repository](https://github.com/kumasumit/ks-zipextractor) · [Releases](https://github.com/kumasumit/ks-zipextractor/releases) |
| **KS JaiPlayer** (`ks-jaiplayer`) | Cross-platform media player for Android phones, Google TV, Windows, and macOS, with a native playback engine on each platform. | Android · Google TV · Windows · macOS | [Repository](https://github.com/kumasumit/ks-jaiplayer) · [Releases](https://github.com/kumasumit/ks-jaiplayer/releases) |
| **KS StreamFlix** (`ks-streamflix`) | Free, open-source home media server for macOS and Windows; browse and stream your library on Android and Google TV. | macOS · Windows · Android · Google TV | [Repository](https://github.com/kumasumit/ks-streamflix) · [Releases](https://github.com/kumasumit/ks-streamflix/releases) |
| **KS Beam** (`ks-beam`) | Cast videos, music, and photos from Android, Windows, or macOS to a TV or projector. | Android · Windows · macOS · Google TV | [Repository](https://github.com/kumasumit/ks-beam) · [Releases](https://github.com/kumasumit/ks-beam/releases) |
| **KS Vault** (`ks-vault`) | Offline-first Android vault for private notes, IDs, and tickets, protected by a pattern or password. | Android | [Repository](https://github.com/kumasumit/ks-vault) · [Releases](https://github.com/kumasumit/ks-vault/releases) |
| **KS Expense Manager** (`ks-expense-manager`) | Minimal, private Android expense tracker for managing personal spending. | Android | [Repository](https://github.com/kumasumit/ks-expense-manager) · [Releases](https://github.com/kumasumit/ks-expense-manager/releases) |

Every app is maintained in its own repository. The landing page links directly to the latest available platform downloads and each app's full release history.

## Privacy and project principles

- **Private by default:** your data stays on your device unless you choose otherwise.
- **No ads or tracking:** the apps avoid advertising and tracking SDKs.
- **Open source:** all KS-Suite projects are released under the [MIT License](LICENSE).
- **Independent apps:** apps build, ship, and work independently; shared generic utilities live in [`ks-utility`](https://github.com/kumasumit/ks-utility).

## Getting the code

Clone this repository and whichever individual app repositories you want to explore:

```bash
git clone https://github.com/kumasumit/ks-suite.git
cd ks-suite
git clone https://github.com/kumasumit/ks-tv-launcher.git
```

The app projects are separate repositories and are not tracked as files in this suite repository. Kotlin apps generally require JDK 17; consult each app's README for its prerequisites, build steps, supported platforms, and release details.

## More information

- [KS-Suite app directory and downloads](https://kumasumit.github.io/ks-suite/)
- [KS-Suite repository](https://github.com/kumasumit/ks-suite)
- [KS-Suite releases](https://github.com/kumasumit/ks-suite/releases)
- [Shared utilities](https://github.com/kumasumit/ks-utility)
- [MIT License](LICENSE)

Copyright © 2026 Kumar Sumit
