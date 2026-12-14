#!/usr/bin/env node
/**
 * Zero-dependency ecosystem health & handoff scanner for KS-Suite + child repos.
 * Used by both Antigravity (Neon) and Claude Code (Opus) at session resume.
 *
 * Usage:
 *   node scripts/suite-status.mjs [--json] [--devices] [--skip-check] [--fetch]
 *
 * Ahead/behind counts are only as fresh as the last `git fetch`. They are `null` when there is nothing to
 * compare with (no upstream, detached HEAD, failed comparison), and the "Remote" column says "verified" only
 * when this run fetched successfully (`--fetch`, opt-in: it needs the network); otherwise "unverified" with
 * the age of the last fetch. A zero is never shown as confirmed equality without a fetch (AST-011).
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// KS_SUITE_ROOT points the scan at another workspace root (used by the tests).
const ROOT = resolve(process.env.KS_SUITE_ROOT || resolve(import.meta.dirname, '..'));
const WORK_PARENT = resolve(ROOT, '..');
const PRIVATE_DIR = join(WORK_PARENT, 'ks-suite-private');
const UTIL_DIR = join(ROOT, 'ks-utility');

const REPOS = [
  { name: '.', path: ROOT, kind: 'hub', state: 'active' },
  { name: 'ks-utility', path: UTIL_DIR, kind: 'utility', state: 'active' },
  { name: 'ks-jaiplayer', path: join(ROOT, 'ks-jaiplayer'), kind: 'kotlin', state: 'active' },
  { name: 'ks-streamflix', path: join(ROOT, 'ks-streamflix'), kind: 'kotlin', state: 'active' },
  { name: 'ks-download-manager', path: join(ROOT, 'ks-download-manager'), kind: 'tauri', state: 'active' },
  { name: 'ks-forge', path: join(ROOT, 'ks-forge'), kind: 'tauri', state: 'active' },
  { name: 'ks-zipextractor', path: join(ROOT, 'ks-zipextractor'), kind: 'kotlin', state: 'active' },
  { name: 'ks-beam', path: join(ROOT, 'ks-beam'), kind: 'kotlin', state: 'paused' },
  { name: 'ks-tv-launcher', path: join(ROOT, 'ks-tv-launcher'), kind: 'kotlin', state: 'paused' },
  { name: 'ks-vault', path: join(ROOT, 'ks-vault'), kind: 'kotlin', state: 'paused' },
  { name: 'ks-expense-manager', path: join(ROOT, 'ks-expense-manager'), kind: 'kotlin', state: 'paused' },
  { name: '../ks-suite-private', path: PRIVATE_DIR, kind: 'private', state: 'active' },
];

function run(cmd, cmdArgs, cwd = ROOT, timeout = 8000) {
  const res = spawnSync(cmd, cmdArgs, { cwd, encoding: 'utf8', timeout });
  return {
    ok: res.status === 0,
    status: res.status,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
  };
}

function newestUtilityTag() {
  const res = run('git', ['tag', '-l', 'v[0-9]*.[0-9]*.[0-9]*', '--sort=-v:refname'], UTIL_DIR);
  if (!res.ok || !res.stdout) return null;
  const tag = res.stdout.split('\n')[0].trim();
  const sha = run('git', ['rev-list', '-n', '1', tag], UTIL_DIR).stdout || null;
  return { tag, sha };
}

function detectUtilityPin(repo) {
  if (repo.kind === 'kotlin') {
    const subSha = run('git', ['rev-parse', 'HEAD'], join(repo.path, 'ks-utility')).stdout || null;
    if (!subSha) return { pin: null, sha: null };
    const tag = run('git', ['describe', '--tags', '--exact-match', subSha], UTIL_DIR).stdout || null;
    return { pin: tag || subSha.slice(0, 7), sha: subSha };
  }
  if (repo.kind === 'tauri') {
    const pkgPath = join(repo.path, 'shared/package.json');
    const cargoPath = join(repo.path, 'shared/src-tauri/Cargo.toml');
    const pkg = existsSync(pkgPath) ? readFileSync(pkgPath, 'utf8') : '';
    const cargo = existsSync(cargoPath) ? readFileSync(cargoPath, 'utf8') : '';
    const m1 = pkg.match(/ks-utility\.git#([^"']+)/);
    const m2 = cargo.match(/ks-utility[^}]*(?:tag|rev)\s*=\s*"([^"]+)"/);
    return { pin: m1?.[1] || m2?.[1] || null, sha: null };
  }
  return { pin: null, sha: null };
}

function detectWorkflowRef(repoPath) {
  const relPath = join(repoPath, '.github/workflows/release.yml');
  if (!existsSync(relPath)) return null;
  const text = readFileSync(relPath, 'utf8');
  if (/ks-utility\/\.github\/workflows\/[^@\s]+@dev/.test(text)) return '@dev';
  if (/ks-utility\/\.github\/workflows\/[^@\s]+@main/.test(text)) return '@main';
  return 'other';
}

/** Seconds since the last fetch that updated this repository's remote refs, or null when unknown. */
function fetchAgeSec(repoPath, upstream) {
  const candidates = [];
  const fh = run('git', ['rev-parse', '--git-path', 'FETCH_HEAD'], repoPath).stdout;
  if (fh) candidates.push(resolve(repoPath, fh));
  if (upstream) {
    const ref = run('git', ['rev-parse', '--git-path', `refs/remotes/${upstream}`], repoPath).stdout;
    if (ref) candidates.push(resolve(repoPath, ref));
  }
  const times = candidates.filter((f) => existsSync(f)).map((f) => statSync(f).mtimeMs);
  return times.length ? Math.max(0, Math.round((Date.now() - Math.max(...times)) / 1000)) : null;
}

const ageText = (sec) => (sec === null ? 'fetch time unknown' : sec < 90 ? `fetched ${sec}s ago` : sec < 5400 ? `fetched ${Math.round(sec / 60)}m ago` : sec < 172800 ? `fetched ${Math.round(sec / 3600)}h ago` : `fetched ${Math.round(sec / 86400)}d ago`);

/**
 * How a checkout stands against its upstream.
 *   compare: 'verified'    this run fetched successfully; counts are current
 *            'unverified'  counts come from the local remote-tracking ref, as old as the last fetch
 *            'unknown'     nothing to compare with: ahead and behind are null
 *            'fetch-failed' --fetch was asked for and failed: counts, if any, are stale
 */
export function remoteStatus(repoPath, { fetch = false } = {}) {
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD'], repoPath).stdout;
  const out = { upstream: null, ahead: null, behind: null, compare: 'unknown', note: 'no upstream', fetchedAgeSec: null };
  if (!branch || branch === 'HEAD') return { ...out, note: 'detached HEAD' };
  const up = run('git', ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'], repoPath);
  if (!up.ok || !up.stdout) return out;
  out.upstream = up.stdout;
  let fetched = false;
  if (fetch) {
    const remoteName = up.stdout.split('/')[0];
    fetched = run('git', ['fetch', '--quiet', remoteName], repoPath, 30000).ok;
  }
  out.fetchedAgeSec = fetched ? 0 : fetchAgeSec(repoPath, up.stdout);
  const ab = run('git', ['rev-list', '--left-right', '--count', '@{u}...HEAD'], repoPath);
  if (!ab.ok || !ab.stdout) return { ...out, compare: 'unknown', note: 'comparison failed' };
  const [behind, ahead] = ab.stdout.split(/\s+/).map(Number);
  out.ahead = ahead;
  out.behind = behind;
  if (fetched) return { ...out, compare: 'verified', note: 'verified' };
  if (fetch) return { ...out, compare: 'fetch-failed', note: `fetch failed, stale (${ageText(out.fetchedAgeSec)})` };
  return { ...out, compare: 'unverified', note: `unverified (${ageText(out.fetchedAgeSec)})` };
}

/** The Remote column: counts only with their freshness; never a bare 0/0. */
export function remoteCell(r) {
  const note = r.remoteNote ?? r.note, compare = r.remote ?? r.compare;
  if (r.ahead === null || r.behind === null) return `unknown (${note})`;
  const counts = `+${r.ahead}/-${r.behind}`;
  return compare === 'verified' ? `verified ${counts}` : `${counts} ${note}`;
}

function inspectRepo(repo, newestTag, { skipCheck = false, fetch = false } = {}) {
  if (!existsSync(join(repo.path, '.git'))) {
    return { name: repo.name, kind: repo.kind, state: repo.state, present: false };
  }
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD'], repo.path).stdout || 'DETACHED';
  const headLine = run('git', ['log', '-1', '--format=%h %s'], repo.path).stdout || '';
  const headSha = run('git', ['rev-parse', 'HEAD'], repo.path).stdout || '';
  const porcelain = run('git', ['status', '--porcelain'], repo.path).stdout;
  const lines = porcelain ? porcelain.split('\n') : [];
  let modified = 0;
  let untracked = 0;
  for (const l of lines) {
    if (l.startsWith('??')) untracked++;
    else if (l.trim()) modified++;
  }
  const remote = remoteStatus(repo.path, { fetch });

  const utilPin = detectUtilityPin(repo);
  const workflowRef = detectWorkflowRef(repo.path);

  let suiteCheck = 'n/a';
  if (!skipCheck && (repo.kind === 'kotlin' || repo.kind === 'tauri' || repo.kind === 'utility')) {
    const tool = join(UTIL_DIR, 'typescript/tools/suite-check.mjs');
    const scArgs = [tool, '.'];
    if (newestTag?.tag && repo.kind !== 'utility') {
      scArgs.push('--newest', newestTag.tag);
      if (newestTag.sha) scArgs.push('--newest-commit', newestTag.sha);
    }
    const sc = run('node', scArgs, repo.path, 15000);
    suiteCheck = sc.ok ? 'OK' : `FAIL (${sc.stdout.split('\n').pop() || sc.stderr.split('\n')[0] || 'err'})`;
  }

  return {
    name: repo.name,
    kind: repo.kind,
    state: repo.state,
    present: true,
    branch,
    head: headLine,
    headSha: headSha.slice(0, 7),
    upstream: remote.upstream,
    ahead: remote.ahead,
    behind: remote.behind,
    remote: remote.compare,
    remoteNote: remote.note,
    fetchedAgeSec: remote.fetchedAgeSec,
    modified,
    untracked,
    utilityPin: utilPin.pin,
    workflowRef,
    suiteCheck,
  };
}

function activeGhUser() {
  const res = run('gh', ['api', 'user', '--jq', '.login'], ROOT, 4000);
  if (res.ok && res.stdout) return res.stdout;
  const st = run('gh', ['auth', 'status'], ROOT, 4000);
  const m = (st.stdout + '\n' + st.stderr).match(/account\s+(\S+)\s+[^\n]*\n[^\n]*Active account:\s*true/);
  return m?.[1] || 'unknown';
}

function scanDevices() {
  const adbRes = run('adb', ['devices', '-l'], ROOT, 4000);
  const winRes = run('ssh', ['-o', 'ConnectTimeout=3', '-o', 'BatchMode=yes', 'win-test', 'hostname'], ROOT, 5000);
  return {
    adb: adbRes.ok ? adbRes.stdout.split('\n').slice(1).filter(Boolean) : ['adb unavailable'],
    winTest: winRes.ok ? `online (${winRes.stdout})` : 'offline/unreachable',
  };
}

export function main(argv) {
  const args = new Set(argv);
  const asJson = args.has('--json');
  const checkDevices = args.has('--devices');
  const skipCheck = args.has('--skip-check');
  const fetch = args.has('--fetch');
  const utilTag = newestUtilityTag();
  const repos = REPOS.map((r) => inspectRepo(r, utilTag, { skipCheck, fetch }));
  const rootDevBuilds = existsSync(join(ROOT, 'windows-dev-builds'))
    ? readdirSync(join(ROOT, 'windows-dev-builds'))
    : [];

  const report = {
    timestampIst: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }) + ' IST',
    newestUtilityTag: utilTag?.tag || null,
    ghActiveUser: checkDevices ? activeGhUser() : undefined,
    devices: checkDevices ? scanDevices() : undefined,
    windowsDevBuildsCount: rootDevBuilds.length,
    repos,
  };

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`KS-Suite Status @ ${report.timestampIst} | ks-utility newest tag: ${report.newestUtilityTag || 'none'}`);
    if (checkDevices) {
      console.log(`gh active user: ${report.ghActiveUser} | win-test: ${report.devices.winTest}`);
      console.log(`adb devices: ${report.devices.adb.length ? report.devices.adb.join(' ; ') : 'none'}`);
    }
    console.log('');
    console.log('Repo                   State   Branch  Remote vs upstream                         Dirty/Untr  Pin         WF     suite-check');
    console.log('---------------------  ------  ------  -----------------------------------------  ----------  ----------  -----  -----------');
    for (const r of repos) {
      if (!r.present) {
        console.log(`${r.name.padEnd(21)}  ${r.state.padEnd(6)}  (missing)`);
        continue;
      }
      const ab = remoteCell(r).padEnd(41);
      const du = `${r.modified}/${r.untracked}`.padEnd(10);
      const pin = (r.utilityPin || '-').padEnd(10);
      const wf = (r.workflowRef || '-').padEnd(5);
      console.log(
        `${r.name.padEnd(21)}  ${r.state.padEnd(6)}  ${r.branch.slice(0, 6).padEnd(6)}  ${ab}  ${du}  ${pin}  ${wf}  ${r.suiteCheck}`,
      );
    }
    if (rootDevBuilds.length) {
      console.log(`\nKS-Suite/windows-dev-builds/ entries (${rootDevBuilds.length}): ${rootDevBuilds.slice(0, 8).join(', ')}${rootDevBuilds.length > 8 ? ' ...' : ''}`);
    }
  }
}

export { inspectRepo, detectUtilityPin, detectWorkflowRef, newestUtilityTag, REPOS, ROOT };

// Runs only as a command, never when a test imports this file.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
