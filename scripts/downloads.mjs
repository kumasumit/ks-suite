// Download counts per release, platform and app, from GitHub's own release counters.
// See specs/download-counts.md. Nothing runs in any app.
//
//   node scripts/downloads.mjs             the tables
//   node scripts/downloads.mjs --json      the same data as JSON
//   node scripts/downloads.mjs --snapshot  today's data into ks-suite-private/downloads/YYYY-MM-DD.json,
//                                          saved with `architecture.mjs save` (the daily job)
//
// Reads the apps from site/apps.json and their published releases through `gh api` (read only).
// No dependencies. A failed call stops the run: partial totals are never printed or saved.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PRIVATE = process.env.KS_PRIVATE_DIR || join(ROOT, "..", "ks-suite-private");

export const PLATFORMS = ["mac", "windows", "android", "google-tv", "chrome"];
const LABELS = { mac: "Mac", windows: "Windows", android: "Android", "google-tv": "Google TV", chrome: "Chrome" };

// Checksums, signatures, attestations, Play bundles and source archives are never counted.
const NOT_COUNTED = /^sha256sums(\.txt)?$|\.(sha256|sig|asc|minisig|intoto\.jsonl|sigstore(\.json)?|aab|blockmap)$|^latest\.json$|\.(tar\.(xz|gz|bz2|zst)|tgz)$/i;

/** The platform a release file counts for; "skip" for a file that is not counted; null if unknown. */
export function platformOf(name, repo) {
  if (NOT_COUNTED.test(name)) return "skip";
  const n = name.toLowerCase();
  if (n.endsWith(".dmg")) return "mac";
  if (n.endsWith(".msi") || n.endsWith(".exe")) return "windows";
  if (n.endsWith(".apk")) return repo.endsWith("/ks-tv-launcher") || n.includes("google-tv") ? "google-tv" : "android";
  if (n.endsWith(".zip") && n.includes("extension")) return "chrome";
  return null;
}

const zero = () => Object.fromEntries(PLATFORMS.map((p) => [p, 0]));
const total = (counts) => PLATFORMS.reduce((n, p) => n + counts[p], 0);

/**
 * One app's numbers from the GitHub releases of its repository. Drafts are left out. The latest
 * release is found per platform (apps tag platforms separately): the newest published release,
 * not a pre-release, that has a file for that platform.
 */
export function summarize(repo, raw) {
  const unknown = [];
  const releases = raw
    .filter((r) => !r.draft)
    .sort((a, b) => b.published_at.localeCompare(a.published_at))
    .map((r) => {
      const counts = zero(), platforms = new Set();
      for (const asset of r.assets) {
        const platform = platformOf(asset.name, repo);
        if (platform === "skip") continue;
        if (!platform) { unknown.push({ repo, tag: r.tag_name, asset: asset.name, downloads: asset.download_count }); continue; }
        counts[platform] += asset.download_count;
        platforms.add(platform);
      }
      return { tag: r.tag_name, published: r.published_at, prerelease: r.prerelease, platforms: [...platforms], counts, total: total(counts) };
    });
  const latest = {}, latestCounts = zero(), all = zero();
  for (const p of PLATFORMS) {
    const found = releases.find((r) => !r.prerelease && r.platforms.includes(p));
    if (found) { latest[p] = { tag: found.tag, published: found.published, downloads: found.counts[p] }; latestCounts[p] = found.counts[p]; }
    all[p] = releases.reduce((n, r) => n + r.counts[p], 0);
  }
  return {
    repo, id: repo.split("/")[1],
    latest: { platforms: latest, counts: latestCounts, total: total(latestCounts) },
    all: { counts: all, total: total(all) },
    releases, unknown,
  };
}

export function report(apps, date = new Date()) {
  const suite = zero(), latestSuite = zero();
  for (const a of apps) for (const p of PLATFORMS) { suite[p] += a.all.counts[p]; latestSuite[p] += a.latest.counts[p]; }
  return {
    generated: date.toISOString(),
    apps: apps.map(({ unknown, ...app }) => app),
    suite: { latest: { counts: latestSuite, total: total(latestSuite) }, all: { counts: suite, total: total(suite) } },
    unclassified: apps.flatMap((a) => a.unknown),
  };
}

export function tables(data) {
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const head = (...extra) => [row(["App", ...PLATFORMS.map((p) => LABELS[p]), "Total", ...extra]),
    row(["---", ...PLATFORMS.map(() => "--:"), "--:", ...extra.map(() => "---")])];
  const cells = (counts, has) => PLATFORMS.map((p) => (has(p) ? counts[p] : "-"));
  const published = (a, p) => a.releases.some((r) => r.platforms.includes(p));
  const tags = (a) => {
    const found = Object.entries(a.latest.platforms);
    const unique = [...new Set(found.map(([, v]) => v.tag))];
    if (unique.length < 2) return unique[0] ?? "-";
    return unique.map((t) => `${t} (${found.filter(([, v]) => v.tag === t).map(([p]) => LABELS[p]).join(", ")})`).join("; ");
  };
  const out = [`Release downloads, ${data.generated.slice(0, 10)} (downloads of release files, not installs; our own included)`,
    "", "## Latest release of each app", "", ...head("Release")];
  for (const a of data.apps) out.push(row([a.id, ...cells(a.latest.counts, (p) => a.latest.platforms[p]), a.latest.total, tags(a)]));
  out.push(row(["Total", ...PLATFORMS.map((p) => data.suite.latest.counts[p]), data.suite.latest.total, ""]));
  out.push("", "## Each app, all releases", "", ...head("Releases"));
  for (const a of data.apps) out.push(row([a.id, ...cells(a.all.counts, (p) => published(a, p)), a.all.total, a.releases.length]));
  out.push("", "## Whole suite, all releases", "", row(["Platform", "Downloads"]), row(["---", "--:"]));
  for (const p of PLATFORMS) out.push(row([LABELS[p], data.suite.all.counts[p]]));
  out.push(row(["Total", data.suite.all.total]));
  out.push("", `Unclassified files (not counted): ${data.unclassified.length || "none"}`);
  for (const u of data.unclassified) out.push(`- ${u.repo} ${u.tag} ${u.asset}: ${u.downloads}`);
  return out.join("\n");
}

const run = (cmd, args, options = {}) => execFileSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options }).trim();

function collect() {
  const { apps } = JSON.parse(readFileSync(join(ROOT, "site", "apps.json"), "utf8"));
  return report(apps.map(({ repo }) =>
    summarize(repo, JSON.parse(run("gh", ["api", "--paginate", "--slurp", `repos/${repo}/releases?per_page=100`])).flat())));
}

// The private README's commit path is `architecture.mjs save`, which commits everything in that
// repository, so it runs only when nothing but snapshots is waiting there.
function snapshot() {
  if (!existsSync(join(PRIVATE, ".git"))) throw new Error(`${PRIVATE} is not a git repository.`);
  const data = collect();
  const now = new Date(), two = (n) => String(n).padStart(2, "0");
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  mkdirSync(join(PRIVATE, "downloads"), { recursive: true });
  writeFileSync(join(PRIVATE, "downloads", `${day}.json`), `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Wrote downloads/${day}.json: ${data.suite.all.total} downloads in all.`);
  const others = run("git", ["-C", PRIVATE, "status", "--porcelain", "--untracked-files=all"])
    .split("\n").filter((l) => l && !/downloads\/\d{4}-\d{2}-\d{2}\.json$/.test(l));
  if (others.length) throw new Error(`Not committed: the private repository has other uncommitted changes (${others.length}). The snapshot is saved and goes in with the next save.`);
  console.log(run(process.execPath, [join(ROOT, "scripts", "architecture.mjs"), "save", `downloads: snapshot ${day}`]));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes("--snapshot")) snapshot();
    else {
      const data = collect();
      console.log(process.argv.includes("--json") ? JSON.stringify(data, null, 2) : tables(data));
    }
  } catch (e) {
    console.error(`${new Date().toISOString()} ${e.message}`);
    process.exit(1);
  }
}
