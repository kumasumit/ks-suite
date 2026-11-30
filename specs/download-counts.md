---
type: Specification
title: Download counts per release, platform and app
description: "Owner's request of 2026-11-30: count how often each release file is downloaded, per platform, per release and per app, from GitHub's own release counters, with no tracking inside any app."
tags: [releases, downloads, reporting]
---

# Download counts per release, platform and app

**Status:** owner's request, 2026-11-30: "track the number of installs on every platform for each release… for the latest release, how many downloads I have across all platforms. Count them individually and… for each app… adding all the platforms." Made by Claude Opus 5.5 · medium effort in the KS-Suite orchestrator session.

## How it counts (no analytics in apps)

The suite rule stays: no analytics, crash-reporting or tracking in any app. Apps send nothing. Instead, the numbers come from **GitHub's own download counter on each release file** (the public `download_count` of each release asset), read through GitHub's API.

What it can and can't tell:

- It counts **downloads of release files**, not installs or active users. One person downloading twice counts twice; a file passed around after download isn't counted.
- **Our own downloads are included:** the owner's device installs from a release, the release workflow's verification jobs, and the apps' updaters downloading an update all add to the count. Sessions install DEV builds from workflow artifacts, which aren't counted. Release verification should read its files without downloading them from the published release where it can, so the counts stay as close to real users as possible.
- Counts are running totals since each file was published; daily snapshots give downloads per day.

## Platform of each file

| Platform | Files |
|---|---|
| Mac | `.dmg` |
| Windows | `.msi`, `.exe` |
| Android (phone) | `.apk` without `google-tv` in the name |
| Google TV | `.apk` with `google-tv` in the name; every `ks-tv-launcher` APK |
| Chrome | the extension's `.zip` |
| Not counted | `SHA256SUMS`, signatures, attestations, `.aab` (kept for a future Play listing), source archives such as `ffmpeg-*.tar.xz` |

## What it reports

1. **Latest release of each app:** downloads per platform and the total across platforms.
2. **Each app, all releases:** per platform and in total.
3. **The whole suite:** per platform and in total.
4. **History:** one snapshot a day, so a release's first day, week and month can be seen.

## Where it lives

- A script in the KS-Suite repository, `scripts/downloads.mjs`, that reads every app repository's public releases (no secret needed beyond the owner's normal `gh` sign-in) and prints the tables above; `--json` writes the same data.
- A daily snapshot (launchd on the owner's Mac, like the private repo's backup) saved in the private repository as `downloads/YYYY-MM-DD.json`, never in a public repository.
- A summary on request in the orchestrator session, and optionally a private page that shows the tables and trends.

## Version history

- 2026-11-30, Claude Opus 5.5 · medium: first version, from the owner's request.
