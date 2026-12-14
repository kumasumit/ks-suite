// node --test scripts/suite-status.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { REPOS, main } from "./suite-status.mjs";

const SCRIPT = fileURLToPath(new URL("./suite-status.mjs", import.meta.url));

test("importing suite-status.mjs runs nothing", () => {
  assert.equal(typeof main, "function");
  assert.ok(REPOS.length >= 10);
});

test("an empty workspace reports every repository as missing", () => {
  const root = mkdtempSync(join(tmpdir(), "ks-status-test-"));
  try {
    const res = spawnSync(process.execPath, [SCRIPT, "--json", "--skip-check"], { encoding: "utf8", env: { ...process.env, KS_SUITE_ROOT: root } });
    assert.equal(res.status, 0, res.stderr);
    const report = JSON.parse(res.stdout);
    assert.equal(report.repos.length, REPOS.length);
    assert.ok(report.repos.every((r) => r.present === false));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// ---- ahead/behind and their freshness (AST-011) ----
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, utimesSync } from "node:fs";
import { remoteCell, remoteStatus } from "./suite-status.mjs";

const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
const git = (dir, ...a) => execFileSync("git", ["-C", dir, ...a], { encoding: "utf8", env: GIT_ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
const commit = (dir, file, text) => { writeFileSync(join(dir, file), text); git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", text); };

/** origin (bare), a clone `work` tracking it, and `other`, a second clone used to move origin. */
function remotes() {
  const base = mkdtempSync(join(tmpdir(), "ks-remote-test-"));
  const origin = join(base, "origin.git"), work = join(base, "work"), other = join(base, "other");
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", origin], { env: GIT_ENV });
  execFileSync("git", ["clone", "-q", origin, other], { env: GIT_ENV, stdio: "ignore" });
  commit(other, "a.txt", "a"); git(other, "push", "-q", "origin", "HEAD:main");
  execFileSync("git", ["clone", "-q", origin, work], { env: GIT_ENV, stdio: "ignore" });
  return { base, origin, work, other, clean: () => rmSync(base, { recursive: true, force: true }) };
}

// issue: AST-011
test("no upstream and a detached HEAD give null counts, never 0/0", () => {
  const base = mkdtempSync(join(tmpdir(), "ks-remote-test-"));
  try {
    const repo = join(base, "r");
    mkdirSync(repo);
    execFileSync("git", ["init", "-q", "-b", "main", repo], { env: GIT_ENV });
    commit(repo, "a.txt", "a");
    let s = remoteStatus(repo);
    assert.deepEqual([s.ahead, s.behind, s.compare, s.upstream], [null, null, "unknown", null]);
    assert.equal(remoteCell({ ...s }), "unknown (no upstream)");
    git(repo, "checkout", "-q", "--detach");
    s = remoteStatus(repo);
    assert.deepEqual([s.ahead, s.behind, s.compare, s.note], [null, null, "unknown", "detached HEAD"]);
    assert.equal(remoteStatus(join(base, "missing")).ahead, null);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

// issue: AST-011
test("without a fetch the counts are unverified and show the fetch age; with --fetch they are verified", () => {
  const r = remotes();
  try {
    commit(r.other, "b.txt", "b"); git(r.other, "push", "-q", "origin", "HEAD:main");
    let s = remoteStatus(r.work);
    assert.deepEqual([s.ahead, s.behind, s.compare], [0, 0, "unverified"]); // origin moved, the local ref has not
    assert.match(remoteCell(s), /^\+0\/-0 unverified \(/);
    assert.doesNotMatch(remoteCell(s), /verified \+0/);
    s = remoteStatus(r.work, { fetch: true });
    assert.deepEqual([s.ahead, s.behind, s.compare, s.fetchedAgeSec], [0, 1, "verified", 0]);
    assert.equal(remoteCell(s), "verified +0/-1");
    commit(r.work, "c.txt", "c");
    assert.equal(remoteCell(remoteStatus(r.work, { fetch: true })), "verified +1/-1");
    // a fetch that cannot reach the remote says so and keeps the stale numbers marked
    git(r.work, "remote", "set-url", "origin", join(r.base, "gone.git"));
    s = remoteStatus(r.work, { fetch: true });
    assert.equal(s.compare, "fetch-failed");
    assert.match(remoteCell(s), /fetch failed, stale/);
  } finally { r.clean(); }
});

// issue: AST-011
test("the fetch age comes from FETCH_HEAD", () => {
  const r = remotes();
  try {
    git(r.work, "fetch", "-q");
    const fh = join(r.work, ".git", "FETCH_HEAD");
    assert.ok(existsSync(fh));
    const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000);
    utimesSync(fh, threeHoursAgo, threeHoursAgo);
    const s = remoteStatus(r.work);
    assert.ok(Math.abs(s.fetchedAgeSec - 3 * 3600) < 120, String(s.fetchedAgeSec));
    assert.match(remoteCell(s), /fetched 3h ago/);
  } finally { r.clean(); }
});

// issue: AST-011
test("the report carries null counts and the comparison state in JSON, and --fetch is opt-in", () => {
  const r = remotes();
  try {
    // the workspace root is a repository with an upstream; the other repositories are missing
    commit(r.other, "b.txt", "b"); git(r.other, "push", "-q", "origin", "HEAD:main");
    const cli = (...flags) => JSON.parse(spawnSync(process.execPath, [SCRIPT, "--json", "--skip-check", ...flags], { encoding: "utf8", env: { ...process.env, KS_SUITE_ROOT: r.work } }).stdout).repos[0];
    let hub = cli();
    assert.deepEqual([hub.ahead, hub.behind, hub.remote], [0, 0, "unverified"]);
    hub = cli("--fetch");
    assert.deepEqual([hub.ahead, hub.behind, hub.remote], [0, 1, "verified"]);
    git(r.work, "branch", "--unset-upstream");
    hub = cli();
    assert.deepEqual([hub.ahead, hub.behind, hub.remote, hub.upstream], [null, null, "unknown", null]);
  } finally { r.clean(); }
});
