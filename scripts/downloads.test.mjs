// node --test scripts/downloads.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { platformOf, report, summarize, tables } from "./downloads.mjs";

const app = "kumasumit/ks-app";

test("each file counts for the platform in specs/download-counts.md", () => {
  const cases = {
    "ks-app-v1.0.0-macos-arm64.dmg": "mac",
    "ks-app-v1.0.0-macos-x64.dmg": "mac",
    "ks-app-v1.0.0-windows-x64.msi": "windows",
    "ks-app-v1.0.0-windows-x64-setup-beta.exe": "windows",
    "ks-app-v1.0.0.apk": "android",
    "app-release.apk": "android",
    "ks-app-v1.0.0-google-tv.apk": "google-tv",
    "ks-app-extension-v1.0.0.zip": "chrome",
    "SHA256SUMS": "skip",
    "SHA256SUMS.txt": "skip",
    "ks-app-v1.0.0.apk.sha256": "skip",
    "ks-app-v1.0.0-windows-x64.msi.sig": "skip",
    "ks-app.intoto.jsonl": "skip",
    "ks-app-v1.0.0.sigstore.json": "skip",
    "ks-app-v1.0.0.aab": "skip",
    "ffmpeg-7.1.tar.xz": "skip",
    "source.tar.gz": "skip",
    "notes.pdf": null,
    "something.zip": null,
  };
  for (const [name, platform] of Object.entries(cases)) assert.equal(platformOf(name, app), platform, name);
});

test("every ks-tv-launcher APK is a Google TV download", () => {
  for (const name of ["app-release.apk", "ks-tv-launcher-v1.0.0.apk"]) {
    assert.equal(platformOf(name, "kumasumit/ks-tv-launcher"), "google-tv", name);
  }
});

const asset = (name, download_count) => ({ name, download_count });
const release = (tag_name, day, assets, more = {}) => ({ tag_name, published_at: `2026-01-${day}T00:00:00Z`, draft: false, prerelease: false, assets, ...more });

test("latest is per platform, drafts and pre-releases aside, and totals add up", () => {
  const summary = summarize(app, [
    release("v1.0.0", "01", [asset("a.dmg", 5), asset("a.apk", 7), asset("SHA256SUMS", 99), asset("odd.bin", 3)]),
    release("android-v1.1.0", "02", [asset("a.apk", 2)]),
    release("v2.0.0-rc", "03", [asset("a.apk", 4)], { prerelease: true }),
    release("v9.0.0", "04", [asset("a.apk", 1000)], { draft: true }),
  ]);
  assert.deepEqual(summary.latest.platforms.android.tag, "android-v1.1.0");
  assert.deepEqual(summary.latest.platforms.mac.tag, "v1.0.0");
  assert.equal(summary.latest.total, 7);
  assert.equal(summary.all.counts.android, 13);
  assert.equal(summary.all.total, 18);
  const data = report([summary]);
  assert.equal(data.suite.all.total, 18);
  assert.equal(data.unclassified.length, 1);
  assert.match(tables(data), /\| ks-app \| 5 \| - \| 2 \| - \| - \| 7 \|/);
});
