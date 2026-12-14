// node --test scripts/win-test.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { UsageError, main } from "./win-test.mjs";

const SCRIPT = fileURLToPath(new URL("./win-test.mjs", import.meta.url));

test("importing win-test.mjs runs nothing", () => {
  assert.equal(typeof main, "function");
});

test("an unknown or incomplete command is a usage error, not a crash", () => {
  assert.throws(() => main([]), UsageError);
  assert.throws(() => main(["run-ui-task"]), UsageError);
  assert.throws(() => main(["install-msi"]), UsageError);
});

test("the command line reports a usage error with a nonzero exit", () => {
  const res = spawnSync(process.execPath, [SCRIPT, "nonsense"], { encoding: "utf8" });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /win-test\.mjs: usage/);
});
