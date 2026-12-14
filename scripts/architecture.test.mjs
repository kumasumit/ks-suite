// node --test scripts/architecture.test.mjs
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { blocks, bySemver, isoWeek, recorded, sha, stamp, stamped } from "./architecture.mjs";

test("the main diagram is the block right after the png marker", () => {
  const md = "# T\n\n```mermaid\ngraph TD\nA-->B\n```\n\n<!-- png: architecture.png -->\n```mermaid\ngraph LR\nX-->Y\n```\n";
  const list = blocks(md);
  assert.equal(list.length, 2);
  assert.deepEqual(list.map((b) => b.main), [false, true]);
  assert.equal(list[1].src, "graph LR\nX-->Y\n");
  assert.equal(list[1].line, 8); // the marker line
});

test("the recorded-state table rows are read", () => {
  const md = "## Recorded state\n\n| `ks-app` | v1.2.3 | v0.29.0 | `abc1234` | x |\n| `ks-utility` | v0.29.0 | — | — | y |\n\n## Next\n| `other` | v1 | v1 | `abc1234` |\n";
  assert.deepEqual(recorded(md).map((r) => [r.app, r.release, r.pin, r.commit]), [
    ["ks-app", "v1.2.3", "v0.29.0", "abc1234"],
    ["ks-utility", "v0.29.0", "—", "—"],
  ]);
});

test("ISO weeks and version ordering", () => {
  assert.equal(isoWeek("20261214"), "2026-W51");
  assert.equal(isoWeek("20210103"), "2020-W53");
  assert.deepEqual(["v0.9.0", "v0.29.1", "v0.29.0"].sort(bySemver), ["v0.29.1", "v0.29.0", "v0.9.0"]);
});

test("the PNG carries the SHA-256 of its source in a tEXt chunk", () => {
  const dir = mkdtempSync(join(tmpdir(), "ks-arch-test-"));
  try {
    // signature, an empty IHDR-less chunk list is enough for stamp(): it only inserts before IEND
    const iend = Buffer.from("0000000049454e44ae426082", "hex");
    const file = join(dir, "a.png");
    writeFileSync(file, Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), iend]));
    assert.equal(stamped(file), null);
    stamp(file, sha("graph TD\n"));
    assert.equal(stamped(file), sha("graph TD\n"));
    assert.equal(stamped(join(dir, "missing.png")), null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
