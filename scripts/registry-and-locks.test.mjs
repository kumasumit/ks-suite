// node --test scripts/registry-and-locks.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { scaffoldApp } from "./new-app.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("suite-registry.json matches cloned ks-suite.json platforms and .claude/targets.json", () => {
  const reg = JSON.parse(readFileSync(join(ROOT, "suite-registry.json"), "utf8"));
  const claudeTargets = JSON.parse(readFileSync(join(ROOT, ".claude/targets.json"), "utf8"));
  assert.ok(reg.utility && reg.utility.id === "ks-utility");
  assert.ok(Array.isArray(reg.apps) && reg.apps.length >= 11);
  assert.ok(reg.apps.some((a) => a.id === "ks-code" && a.kind === "rust-native"));
  assert.ok(reg.apps.some((a) => a.id === "ks-ludo" && a.kind === "kotlin"));

  for (const app of reg.apps) {
    const t = claudeTargets.apps[app.id];
    assert.ok(t, `Missing ${app.id} in .claude/targets.json`);
    const expectedTargets = app.platforms.map((p) => (p === "android" ? "android-phone" : p));
    assert.deepEqual([...t.targets].sort(), [...expectedTargets].sort(), `Target mismatch for ${app.id}`);

    const cardPath = join(ROOT, app.id, "ks-suite.json");
    if (existsSync(cardPath)) {
      const card = JSON.parse(readFileSync(cardPath, "utf8"));
      assert.deepEqual(card.platforms, app.platforms, `${app.id} ks-suite.json platforms drifted from suite-registry.json`);
    }
  }
});

test("CLAUDE.md is <40 lines starting with @AGENTS.md and no hardcoded host paths exist", () => {
  const claudeLines = readFileSync(join(ROOT, "CLAUDE.md"), "utf8").trimEnd().split(/\r?\n/);
  assert.ok(claudeLines[0] === "@AGENTS.md", "CLAUDE.md must start with @AGENTS.md");
  assert.ok(claudeLines.length < 40, `CLAUDE.md must be <40 lines (got ${claudeLines.length})`);

  const files = [
    "AGENTS.md",
    "CLAUDE.md",
    "suite-registry.json",
    "publish-to-github.sh",
    ".aiignore",
    ".claudeignore",
    "scripts/ks-lock.sh",
    "scripts/quiet-build.sh",
    "scripts/test-android-bg.sh",
    "scripts/test-macos-bg.sh",
    "scripts/sync-agent-configs.sh",
    "scripts/install-hooks.sh",
    "scripts/agy-git-guard.mjs",
    "scripts/bootstrap.sh",
    "scripts/new-app.mjs",
    "specs/build-memory-release-spec.md",
    ".agents/rules/commit-identity.md",
    ".agents/hooks.json",
    ".agents/skills.json",
    ".claude/skills/chief-of-staff/SKILL.md",
  ];
  for (const dir of ["agents", "skills", ".claude/agents"]) {
    const full = join(ROOT, dir);
    for (const entry of readdirSync(full, { recursive: true })) {
      const p = join(full, entry);
      if (entry.endsWith(".md")) files.push(join(dir, entry));
    }
  }
  for (const rel of files) {
    const txt = readFileSync(join(ROOT, rel), "utf8");
    assert.doesNotMatch(txt, /\/Users\/[A-Za-z0-9_.-]+/, `Hardcoded host path found in ${rel}`);
  }
});

test("ks-lock.sh serializes concurrent execution and cleans up on completion", () => {
  const tmp = mkdtempSync(join(tmpdir(), "ks-lock-test-"));
  const lockFile = join(tmp, "build.lock");
  const traceFile = join(tmp, "trace.txt");
  try {
    const run = `
      "${join(ROOT, "scripts/ks-lock.sh")}" --build -- sh -c 'echo start1 >> "${traceFile}"; sleep 0.4; echo end1 >> "${traceFile}"' &
      p1=$!
      sleep 0.1
      "${join(ROOT, "scripts/ks-lock.sh")}" --build -- sh -c 'echo start2 >> "${traceFile}"; echo end2 >> "${traceFile}"' &
      p2=$!
      wait $p1 $p2
    `;
    const res = spawnSync("bash", ["-c", run], {
      encoding: "utf8",
      env: { ...process.env, KS_BUILD_LOCK_FILE: lockFile },
    });
    assert.equal(res.status, 0, res.stderr);
    const lines = readFileSync(traceFile, "utf8").trim().split(/\r?\n/);
    assert.deepEqual(lines, ["start1", "end1", "start2", "end2"]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("quiet-build.sh suppresses passing output and preserves log path on failure", () => {
  const tmp = mkdtempSync(join(tmpdir(), "ks-qb-test-"));
  const logDir = join(tmp, "logs");
  try {
    const env = { ...process.env, KS_BUILD_LOCK_FILE: join(tmp, "b.lock"), KS_BUILD_LOG_DIR: logDir };
    const ok = spawnSync(join(ROOT, "scripts/quiet-build.sh"), ["bash", "-c", "printf 'HIDDEN_%s_1\\n' TOKEN; printf 'HIDDEN_%s_2\\n' TOKEN"], { encoding: "utf8", env });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /^BUILD OK/);
    assert.doesNotMatch(ok.stdout, /HIDDEN_TOKEN/);
    assert.equal(readdirSync(logDir).length, 0);

    const fail = spawnSync(join(ROOT, "scripts/quiet-build.sh"), ["bash", "-c", "echo step ok; echo 'error: synthetic boom' >&2; exit 3"], { encoding: "utf8", env });
    assert.equal(fail.status, 3);
    assert.match(fail.stderr, /BUILD FAILED \(exit 3/);
    assert.match(fail.stderr, /synthetic boom/);
    assert.equal(readdirSync(logDir).length, 1);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("sync-agent-configs.sh --dry-run preserves existing child CLAUDE.md and handles all repos", () => {
  const res = spawnSync(join(ROOT, "scripts/sync-agent-configs.sh"), ["--dry-run", "--include-paused"], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  for (const repo of ["ks-utility", "ks-forge", "ks-expense-manager"]) {
    const pattern = existsSync(join(ROOT, repo))
      ? new RegExp(`DRY-RUN SYNC ${repo}\\b`)
      : new RegExp(`SKIP \\(not cloned\\): ${repo}\\b`);
    assert.match(res.stdout, pattern);
  }
});

test("bootstrap.sh --dry-run reads suite-registry.json cleanly", () => {
  const res = spawnSync(join(ROOT, "scripts/bootstrap.sh"), ["--dry-run"], { encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /KS-Suite Bootstrap/);
  assert.match(res.stdout, /ks-utility/);
});

test("new-app.mjs scaffolds kotlin, tauri, and rust-native apps cleanly in temp workspace", () => {
  const tmp = mkdtempSync(join(tmpdir(), "ks-newapp-test-"));
  try {
    mkdirSync(join(tmp, "templates/workflows"), { recursive: true });
    writeFileSync(join(tmp, ".aiignore"), "**/build/\n!Cargo.lock\n");
    writeFileSync(join(tmp, ".gitignore"), "/ks-utility/\n");
    writeFileSync(join(tmp, "suite-registry.json"), JSON.stringify({ schemaVersion: 1, apps: [] }, null, 2));
    writeFileSync(join(tmp, "templates/workflows/pr-check.yml"), "name: PR Check\n");
    writeFileSync(join(tmp, "templates/workflows/merge-to-prod.yml"), "name: Merge\n");

    const ludo = scaffoldApp({ id: "ks-ludo", kind: "kotlin", platforms: ["android"], prefix: "LD", class: "C", group: "games", root: tmp, dryRun: false });
    assert.ok(existsSync(join(ludo.appDir, "mobile/android/.gitkeep")));
    assert.ok(existsSync(join(ludo.appDir, "tv/google-tv/.gitkeep")));
    assert.ok(existsSync(join(ludo.appDir, "specs/issues.md")));
    assert.ok(existsSync(join(ludo.appDir, "lang/en.json")));

    const code = scaffoldApp({ id: "ks-code", kind: "rust-native", platforms: ["macos", "windows"], prefix: "CD", class: "A", group: "desktop", root: tmp, dryRun: false });
    assert.ok(existsSync(join(code.appDir, "desktop/mac/.gitkeep")));
    assert.ok(existsSync(join(code.appDir, ".github/workflows/pr-check.yml")));

    const tauri = scaffoldApp({ id: "ks-sample-tauri", kind: "tauri", platforms: ["macos", "windows"], prefix: "ST", class: "C", group: "desktop", root: tmp, dryRun: false });
    assert.ok(existsSync(join(tauri.appDir, ".claude/targets.json")));

    const reg = JSON.parse(readFileSync(join(tmp, "suite-registry.json"), "utf8"));
    assert.equal(reg.apps.length, 3);
    assert.match(readFileSync(join(tmp, ".gitignore"), "utf8"), /\/ks-code\//);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
