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
