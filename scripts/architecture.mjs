#!/usr/bin/env node
// Keeps the suite architecture page and its PNG in step. The page lives in the git-ignored,
// local .ks-private/ folder (owner, 2026-11-29); without that folder it falls back to specs/.
// This script holds no architecture content. Deterministic: it validates, renders and flags; it
// never decides or edits the architecture text.
//
//   node scripts/architecture.mjs render   validate every Mermaid block, render the main one to
//                                          architecture.png (skipped when it is unchanged)
//   node scripts/architecture.mjs check    validate the blocks; the PNG was rendered from the
//                                          current main block; every app in site/apps.json is
//                                          covered; relative links resolve. Exit 1 on a problem
//   node scripts/architecture.mjs drift    compare the "Recorded state" table with each app's
//                                          newest GitHub release, its ks-utility pin and its
//                                          architecture-relevant files since the recorded commit;
//                                          prints what needs a doc update (exit 2), never edits
//
// The main diagram is the ```mermaid block right after the line <!-- png: architecture.png -->.
// The PNG carries the SHA-256 of that block in a tEXt chunk, so "check" needs no second copy.
// render and check need `npm ci` in scripts/ (Mermaid CLI, pinned in scripts/package.json).
// drift reads app repositories through local clones in the workspace when present, else `gh api`.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32 } from "node:zlib";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = existsSync(join(ROOT, ".ks-private/architecture.md")) ? join(ROOT, ".ks-private") : join(ROOT, "specs");
const DOC = join(DIR, "architecture.md");
const PNG = join(DIR, "architecture.png");
const MMDC = join(ROOT, "scripts/node_modules/.bin/mmdc");
const KEY = "ks-source-sha256";
// Files whose change in an app usually changes the architecture (stack, deps, platforms, release).
const WATCHED = [".gitmodules", "settings.gradle.kts", "gradle/libs.versions.toml", "package.json",
  "src-tauri/Cargo.toml", "shared/src-tauri/Cargo.toml", "shared/package.json", ".github/workflows/release.yml", "ks-suite.json",
  "ks-suite-check.json"];

const sha = (s) => createHash("sha256").update(s).digest("hex");
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts }).trim();

function blocks(md) {
  const out = [];
  const re = /(<!-- png: architecture\.png -->\s*\n)?```mermaid\n([\s\S]*?)```/g;
  for (let m; (m = re.exec(md));) out.push({ main: Boolean(m[1]), src: m[2], line: md.slice(0, m.index).split("\n").length });
  return out;
}

function mmdc(src, out, extra = []) {
  const dir = mkdtempSync(join(tmpdir(), "ks-arch-"));
  try {
    const input = join(dir, "in.mmd");
    writeFileSync(input, src);
    // GitHub's Ubuntu 24.04 runners block Chromium's sandbox; the input is this repository's own page.
    const ci = process.env.CI ? ["-p", join(ROOT, "scripts/puppeteer-ci.json")] : [];
    run(MMDC, ["-q", "-i", input, "-o", out, "-b", "white", ...ci, ...extra]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

function validate(list) {
  if (!existsSync(MMDC)) throw new Error("Mermaid CLI missing: run `npm ci` in scripts/.");
  const problems = [];
  const dir = mkdtempSync(join(tmpdir(), "ks-arch-svg-"));
  list.forEach((b, i) => {
    try { mmdc(b.src, join(dir, `${i}.svg`)); } catch (e) { problems.push(`Mermaid block at line ${b.line} does not render: ${String(e.stderr || e.message).split("\n").find(Boolean)}`); }
  });
  rmSync(dir, { recursive: true, force: true });
  return problems;
}

// PNG tEXt chunk: keyword, NUL, text. Inserted right before IEND.
function stamp(file, value) {
  const png = readFileSync(file);
  const data = Buffer.from(`${KEY}\0${value}`, "latin1");
  const type = Buffer.from("tEXt", "latin1");
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([type, data])) >>> 0);
  const iend = png.length - 12;
  writeFileSync(file, Buffer.concat([png.subarray(0, iend), len, type, data, crc, png.subarray(iend)]));
}

function stamped(file) {
  if (!existsSync(file)) return null;
  const png = readFileSync(file);
  for (let p = 8; p + 8 <= png.length;) {
    const n = png.readUInt32BE(p), type = png.toString("latin1", p + 4, p + 8);
    if (type === "tEXt") {
      const [k, v] = png.toString("latin1", p + 8, p + 8 + n).split("\0");
      if (k === KEY) return v;
    }
    p += 12 + n;
  }
  return null;
}

function mainBlock(list) {
  const mains = list.filter((b) => b.main);
  if (mains.length !== 1) throw new Error(`Expected exactly one Mermaid block after <!-- png: architecture.png -->, found ${mains.length}.`);
  return mains[0];
}

function render() {
  const list = blocks(readFileSync(DOC, "utf8"));
  const problems = validate(list);
  if (problems.length) { problems.forEach((p) => console.error(p)); process.exit(1); }
  const main = mainBlock(list), want = sha(main.src);
  if (stamped(PNG) === want) { console.log("architecture.png is already current; not rendered."); return; }
  mmdc(main.src, PNG, ["-s", "2"]);
  stamp(PNG, want);
  console.log(`Rendered ${PNG.slice(ROOT.length + 1)} from the block at line ${main.line}.`);
}

function check() {
  const md = readFileSync(DOC, "utf8");
  const list = blocks(md);
  const problems = validate(list);
  try {
    if (stamped(PNG) !== sha(mainBlock(list).src)) problems.push("architecture.png was not rendered from the current main diagram: run `node scripts/architecture.mjs render`.");
  } catch (e) { problems.push(e.message); }
  const registry = JSON.parse(readFileSync(join(ROOT, "site/apps.json"), "utf8")).apps.map((a) => a.repo.split("/")[1]);
  for (const app of registry) if (!md.includes(`\`${app}\``)) problems.push(`${app} is in site/apps.json but not in architecture.md.`);
  for (const [, target] of md.matchAll(/\]\((?!https?:|#)([^)#\s]+)(?:#[^)]*)?\)/g)) {
    if (!existsSync(join(DIR, target))) problems.push(`Broken relative link: ${target}`);
  }
  if (problems.length) { problems.forEach((p) => console.error(`::error::${p}`)); process.exit(1); }
  console.log(`architecture.md: ${list.length} Mermaid blocks valid, PNG current, ${registry.length} registered apps covered.`);
}

// "Recorded state" table rows: | `app` | latest release | ks-utility pin | recorded dev commit | ...
function recorded(md) {
  const sec = md.split(/^## Recorded state/m)[1]?.split(/^## /m)[0] ?? "";
  return [...sec.matchAll(/^\| `([\w-]+)` \| `?([^|`]*?)`? \| `?([^|`]*?)`? \| `?([0-9a-f]{7,40}|—)`? \|/gm)]
    .map(([, app, release, pin, commit]) => ({ app, release: release.trim(), pin: pin.trim(), commit }));
}

function gh(path) { return JSON.parse(run("gh", ["api", path])); }

const semver = (t) => t.replace(/^v/, "").split(".").map(Number);
const bySemver = (a, b) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };

// ks-utility publishes tags, not GitHub releases; the apps publish releases.
function newestRelease(app) {
  if (app === "ks-utility") return gh("repos/kumasumit/ks-utility/tags?per_page=100").map((t) => t.name).filter((t) => /^v\d+\.\d+\.\d+$/.test(t)).sort(bySemver)[0] ?? "none";
  const rels = gh(`repos/kumasumit/${app}/releases?per_page=30`).filter((r) => !r.draft && !r.prerelease);
  rels.sort((a, b) => b.published_at.localeCompare(a.published_at));
  return rels[0]?.tag_name ?? "none";
}

function pinOf(app) {
  const local = join(ROOT, app);
  const read = (f) => {
    if (existsSync(join(local, ".git"))) { try { return run("git", ["-C", local, "show", `origin/dev:${f}`]); } catch { return null; } }
    try { return run("gh", ["api", `repos/kumasumit/${app}/contents/${f}?ref=dev`, "-H", "Accept: application/vnd.github.raw+json"]); } catch { return null; }
  };
  for (const f of ["shared/src-tauri/Cargo.toml", "src-tauri/Cargo.toml"]) {
    const tauri = read(f)?.match(/ks-utility[^\n]*(?:tag|rev)\s*=\s*"([^"]+)"/);
    if (tauri) return tauri[1];
  }
  if (existsSync(join(local, ".git"))) {
    try {
      const sub = run("git", ["-C", local, "ls-tree", "origin/dev", "ks-utility"]).split(/\s+/)[2];
      return sub ? describeUtility(sub) : "none";
    } catch { return "unknown"; }
  }
  try { return describeUtility(gh(`repos/kumasumit/${app}/contents/ks-utility?ref=dev`).sha); } catch { return "unknown"; }
}

function describeUtility(commit) {
  const util = join(ROOT, "ks-utility");
  if (existsSync(join(util, ".git"))) {
    try { return run("git", ["-C", util, "describe", "--tags", "--exact-match", commit]); } catch { return commit.slice(0, 7); }
  }
  const tags = gh("repos/kumasumit/ks-utility/tags?per_page=100");
  return tags.find((t) => t.commit.sha === commit)?.name ?? commit.slice(0, 7);
}

function changedSince(app, commit) {
  if (commit === "—") return [];
  const local = join(ROOT, app);
  if (existsSync(join(local, ".git"))) {
    try { return run("git", ["-C", local, "diff", "--name-only", `${commit}..origin/dev`, "--", ...WATCHED]).split("\n").filter(Boolean); } catch { return ["(recorded commit not found)"]; }
  }
  try { return gh(`repos/kumasumit/${app}/compare/${commit}...dev`).files.map((f) => f.filename).filter((f) => WATCHED.includes(f)); } catch { return ["(compare failed)"]; }
}

function drift() {
  const rows = recorded(readFileSync(DOC, "utf8"));
  if (!rows.length) throw new Error("No rows found under '## Recorded state'.");
  let flagged = 0;
  for (const r of rows) {
    const notes = [];
    const rel = newestRelease(r.app);
    if (rel !== r.release) notes.push(`newest release ${rel}, recorded ${r.release}`);
    if (r.app !== "ks-utility") {
      const pin = pinOf(r.app);
      if (pin !== r.pin) notes.push(`ks-utility pin on dev ${pin}, recorded ${r.pin}`);
    }
    const files = changedSince(r.app, r.commit);
    if (files.length) notes.push(`changed since ${r.commit}: ${files.join(", ")}`);
    if (notes.length) { flagged++; console.log(`${r.app}: ${notes.join("; ")}`); }
  }
  if (flagged) { console.log(`${flagged} repositories need a look; update architecture.md if the architecture changed.`); process.exit(2); }
  console.log("No drift from the recorded state.");
}

const cmd = process.argv[2];
try {
  const fn = { render, check, drift }[cmd];
  if (!fn) { console.error("Usage: architecture.mjs render|check|drift"); process.exit(64); }
  fn();
} catch (e) { console.error(e.message); process.exit(1); }
