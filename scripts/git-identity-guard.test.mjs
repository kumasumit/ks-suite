// node --test scripts/git-identity-guard.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ALLOWED_EMAILS, evaluateGitCommand } from "./agy-git-guard.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function makeTempRepo(email = "coding.kumarsumit@gmail.com") {
  const dir = mkdtempSync(join(tmpdir(), "ks-git-guard-"));
  const init = spawnSync("git", ["init", "-q"], { cwd: dir, encoding: "utf8" });
  assert.equal(init.status, 0, init.stderr);
  spawnSync("git", ["config", "--local", "user.name", "Kumar Sumit"], { cwd: dir });
  spawnSync("git", ["config", "--local", "user.email", email], { cwd: dir });
  writeFileSync(join(dir, "file.txt"), "hello\n");
  spawnSync("git", ["add", "file.txt"], { cwd: dir });
  return dir;
}

test("evaluateGitCommand allows non-commit commands", () => {
  assert.deepEqual(evaluateGitCommand("git status", ROOT), { decision: "allow" });
  assert.deepEqual(evaluateGitCommand("npm test", ROOT), { decision: "allow" });
});

test("evaluateGitCommand enforces allowed email and blocks AI trailers", () => {
  assert.ok(ALLOWED_EMAILS.has("coding.kumarsumit@gmail.com"));
  const goodRepo = makeTempRepo("coding.kumarsumit@gmail.com");
  const badRepo = makeTempRepo("other@example.com");
  try {
    assert.deepEqual(
      evaluateGitCommand('git commit -m "feat: ok"', goodRepo),
      { decision: "allow" }
    );

    const denyBadLocal = evaluateGitCommand('git commit -m "feat: bad"', badRepo);
    assert.equal(denyBadLocal.decision, "deny");
    assert.match(denyBadLocal.reason, /coding\.kumarsumit@gmail\.com/);

    const denyDashC = evaluateGitCommand(`git -C "${badRepo}" commit -m "feat: bad"`, goodRepo);
    assert.equal(denyDashC.decision, "deny");

    const denyDashLowerC = evaluateGitCommand(
      'git -c user.email=other@example.com commit -m "feat: bad"',
      goodRepo
    );
    assert.equal(denyDashLowerC.decision, "deny");

    const denyEnv = evaluateGitCommand(
      'GIT_AUTHOR_EMAIL=other@example.com git commit -m "feat: bad"',
      goodRepo
    );
    assert.equal(denyEnv.decision, "deny");

    const denyTrailer = evaluateGitCommand(
      'git commit -m "msg\n\nCo-Authored-By: Claude <noreply@anthropic.com>"',
      goodRepo
    );
    assert.equal(denyTrailer.decision, "deny");
  } finally {
    rmSync(goodRepo, { recursive: true, force: true });
    rmSync(badRepo, { recursive: true, force: true });
  }
});

test("install-hooks.sh --repo sets local identity and enforces pre-commit & commit-msg", () => {
  const repo = makeTempRepo("wrong@example.com");
  try {
    const install = spawnSync("sh", [join(ROOT, "scripts/install-hooks.sh"), "--repo", repo], {
      encoding: "utf8",
    });
    assert.equal(install.status, 0, install.stderr);

    const localEmail = spawnSync("git", ["config", "--local", "user.email"], {
      cwd: repo,
      encoding: "utf8",
    });
    assert.equal(localEmail.stdout.trim(), "coding.kumarsumit@gmail.com");

    const localName = spawnSync("git", ["config", "--local", "user.name"], {
      cwd: repo,
      encoding: "utf8",
    });
    assert.equal(localName.stdout.trim(), "Kumar Sumit");

    const badAuthorCommit = spawnSync("git", ["commit", "-m", "bad email"], {
      cwd: repo,
      encoding: "utf8",
      env: { ...process.env, GIT_AUTHOR_EMAIL: "other@example.com" },
    });
    assert.notEqual(badAuthorCommit.status, 0);
    assert.match(badAuthorCommit.stderr, /coding\.kumarsumit@gmail\.com/);

    const badTrailerCommit = spawnSync(
      "git",
      ["commit", "-m", "ok subject\n\nCo-Authored-By: Bot <bot@example.com>"],
      { cwd: repo, encoding: "utf8" }
    );
    assert.notEqual(badTrailerCommit.status, 0);
    assert.match(badTrailerCommit.stderr, /AI attribution/);

    const okCommit = spawnSync("git", ["commit", "-m", "chore: valid local commit"], {
      cwd: repo,
      encoding: "utf8",
    });
    assert.equal(okCommit.status, 0, okCommit.stderr);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test(".agents/hooks.json and .agents/skills.json are valid and portable", () => {
  const hooksRaw = readFileSync(join(ROOT, ".agents/hooks.json"), "utf8");
  const skillsRaw = readFileSync(join(ROOT, ".agents/skills.json"), "utf8");
  const hooks = JSON.parse(hooksRaw);
  const skills = JSON.parse(skillsRaw);

  assert.ok(hooks["ks-git-identity-guard"]?.PreToolUse?.[0]?.matcher === "run_command");
  assert.ok(Array.isArray(skills.entries) && skills.entries[0]?.path === "skills");
  assert.doesNotMatch(hooksRaw, /\/Users\/[A-Za-z0-9_.-]+/);
  assert.doesNotMatch(skillsRaw, /\/Users\/[A-Za-z0-9_.-]+/);
});
