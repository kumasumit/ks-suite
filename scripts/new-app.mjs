#!/usr/bin/env node
/**
 * One-command plug-and-play scaffolder for KS-Suite apps (`kotlin`, `tauri`, `rust-native`).
 * Generates all ks-suite-check-compliant folders, metadata, OKF v0.2 specs, EN/HI langs,
 * vendor-neutral .aiignore/.claude/targets.json, CI/release workflows, and registry entry.
 *
 * Usage:
 *   node scripts/new-app.mjs <id> --kind <kotlin|tauri|rust-native> --platforms <p1,p2> --prefix <XX> [--name "App Name"] [--class A|B|C] [--group media|desktop|mobile|games] [--dry-run] [--root <dir>]
 */
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PLATFORM_FOLDERS = ["mobile/android", "mobile/ios", "tv/google-tv", "desktop/mac", "desktop/windows", "shared"];
const PLATFORM_AGENTS = {
  android: "android-phone",
  "google-tv": "google-tv",
  macos: "macos-desktop",
  windows: "windows-desktop",
  chrome: "chrome-ext",
};

function parseArgs(argv) {
  const opts = { platforms: [], class: "C", group: "desktop", dryRun: false, root: DEFAULT_ROOT };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--kind") opts.kind = argv[++i];
    else if (a === "--platforms") opts.platforms = (argv[++i] || "").split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--prefix") opts.prefix = (argv[++i] || "").toUpperCase();
    else if (a === "--name") opts.name = argv[++i];
    else if (a === "--class") opts.class = (argv[++i] || "C").toUpperCase();
    else if (a === "--group") opts.group = argv[++i];
    else if (a === "--root") opts.root = resolve(argv[++i]);
    else if (a === "--dry-run") opts.dryRun = true;
    else if (!a.startsWith("-")) pos.push(a);
    else throw new Error(`Unknown flag: ${a}`);
  }
  opts.id = pos[0];
  if (!opts.id || !/^ks-[a-z0-9-]+$/.test(opts.id)) {
    throw new Error("App id must match ks-<name> (lowercase, digits, hyphens)");
  }
  if (!["kotlin", "tauri", "rust-native"].includes(opts.kind)) {
    throw new Error("--kind must be kotlin, tauri, or rust-native");
  }
  if (!opts.platforms.length) throw new Error("--platforms required (e.g. android or macos,windows)");
  for (const p of opts.platforms) {
    if (!PLATFORM_AGENTS[p]) throw new Error(`Unsupported platform '${p}'`);
  }
  if (!opts.prefix || !/^[A-Z]{2,4}$/.test(opts.prefix)) {
    throw new Error("--prefix required (2-4 uppercase letters, e.g. CD or LD)");
  }
  if (!["A", "B", "C"].includes(opts.class)) throw new Error("--class must be A, B, or C");
  if (!opts.name) {
    opts.name = "KS " + opts.id.slice(3).split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  }
  return opts;
}

export function scaffoldApp(opts) {
  const root = resolve(opts.root);
  const appDir = join(root, opts.id);
  const regPath = join(root, "suite-registry.json");
  const pkgSuffix = opts.id.replace(/^ks-/, "").replace(/-/g, "");
  const targets = opts.platforms.map((p) => (p === "android" ? "android-phone" : p));
  const agents = [...new Set(opts.platforms.map((p) => `${PLATFORM_AGENTS[p]}-agent`))];

  const today = new Date().toISOString().slice(0, 10);
  const files = new Map();

  for (const folder of PLATFORM_FOLDERS) {
    files.set(`${folder}/.gitkeep`, "");
  }

  files.set("ks-suite.json", JSON.stringify({
    name: opts.name,
    group: opts.group,
    icon: opts.id === "ks-code" ? "code2" : opts.id === "ks-ludo" ? "gamepad2" : "box",
    platforms: opts.platforms,
    stack: opts.kind === "rust-native" ? "Rust · gpui" : opts.kind === "tauri" ? "Rust · Tauri" : "Kotlin · Compose",
    tagline: {
      en: `${opts.name} (offline, privacy-first).`,
      hi: `${opts.name} (ऑफ़लाइन और प्राइवेसी-प्रथम)।`,
    },
  }, null, 2) + "\n");

  files.set("specs/index.md", `---\nokf_version: "0.2"\n---\n\n# Specifications\n\n* [Progress](progress.md) - Current build status and next actions.\n* [Issues](issues.md) - Issue ledger (${opts.prefix}-NNN).\n`);
  files.set("specs/issues.md", `# Issues (${opts.id})\n\n| ID | Found | Platform | Issue | Status | Fixed in | Test |\n|---|---|---|---|---|---|---|\n`);
  files.set("specs/progress.md", `# Progress\n\n- Initialized ${today} via \`new-app.mjs\` (\`${opts.kind}\`, platforms: \`${opts.platforms.join(", ")}\`).\n`);
  files.set("specs/log.md", `# ${today}\n\n* **Initialization**: Scaffolded \`${opts.id}\` with OKF v0.2 specs, 5 platform folders, and suite conformance stubs.\n`);

  const enJson = { app: { name: opts.name } };
  const hiJson = { app: { name: opts.name } };
  files.set("lang/en.json", JSON.stringify(enJson, null, 2) + "\n");
  files.set("lang/hi.json", JSON.stringify(hiJson, null, 2) + "\n");

  const aiignore = existsSync(join(root, ".aiignore")) ? readFileSync(join(root, ".aiignore"), "utf8") : "**/build/\n**/target/\n!Cargo.lock\n!package-lock.json\n";
  files.set(".aiignore", aiignore);
  files.set(".claudeignore", aiignore);
  files.set(".claude/targets.json", JSON.stringify({ app: opts.id, targets, agents }, null, 2) + "\n");

  files.set("CLAUDE.md", [
    "<!-- ks-suite:managed:start -->",
    `<!-- Auto-synced from KS-Suite. Read ../AGENTS.md + .claude/targets.json for universal rules and target workers for ${opts.id}. -->`,
    "<!-- Wrap builds with ../scripts/quiet-build.sh (16 GB RAM build lock) and keep tests XML/ARIA-first. -->",
    "<!-- ks-suite:managed:end -->",
    "",
    `# ${opts.id}`,
    "",
    `${opts.name}. Package/Bundle ID: \`com.ks.${pkgSuffix}\`. Class ${opts.class}.`,
    `- Stack: \`${opts.kind}\` (${opts.platforms.join(", ")})`,
    `- Specs: \`specs/index.md\`, issue prefix \`${opts.prefix}\``,
    "",
  ].join("\n"));

  for (const wf of ["pr-check.yml", "merge-to-prod.yml"]) {
    const tpl = join(root, "templates/workflows", wf);
    if (existsSync(tpl)) {
      files.set(`.github/workflows/${wf}`, readFileSync(tpl, "utf8"));
    }
  }

  if (opts.dryRun) {
    return { appDir, created: Array.from(files.keys()), dryRun: true };
  }

  if (existsSync(appDir)) throw new Error(`Target folder already exists: ${appDir}`);
  for (const [rel, content] of files.entries()) {
    const full = join(appDir, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }

  // Register in suite-registry.json if present
  if (existsSync(regPath)) {
    const reg = JSON.parse(readFileSync(regPath, "utf8"));
    reg.apps = reg.apps || [];
    const idx = reg.apps.findIndex((a) => a.id === opts.id);
    const entry = {
      id: opts.id,
      name: opts.name,
      kind: opts.kind,
      state: "active",
      class: opts.class,
      group: opts.group,
      platforms: opts.platforms,
      issuePrefix: opts.prefix,
    };
    if (idx >= 0) reg.apps[idx] = entry;
    else reg.apps.push(entry);
    writeFileSync(regPath, JSON.stringify(reg, null, 2) + "\n");
  }

  // Ensure .gitignore ignores /<id>/
  const giPath = join(root, ".gitignore");
  if (existsSync(giPath)) {
    const gi = readFileSync(giPath, "utf8");
    const line = `/${opts.id}/`;
    if (!gi.split(/\r?\n/).includes(line)) {
      writeFileSync(giPath, gi.trimEnd() + `\n${line}\n`);
    }
  }

  return { appDir, created: Array.from(files.keys()), dryRun: false };
}

export function main(argv) {
  const opts = parseArgs(argv);
  const res = scaffoldApp(opts);
  if (res.dryRun) {
    console.log(`DRY-RUN: would create ${res.created.length} file(s) under ${res.appDir}`);
    return 0;
  }
  console.log(`Scaffolded ${opts.id} (${res.created.length} files) at ${res.appDir}`);
  console.log("Next (signing first, per specs/versioning-signing.md):");
  console.log(`  gh repo create kumasumit/${opts.id} --public`);
  console.log(`  base64 -i ~/keys/ks-release.jks | gh secret set KEYSTORE_BASE64 -R kumasumit/${opts.id}`);
  console.log(`  gh secret set KEY_ALIAS -R kumasumit/${opts.id} --body ks-release`);
  console.log(`  Create ../ks-suite-private/apps/${opts.id}/README.md before first release.`);
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exit(main(process.argv.slice(2))); } catch (e) { console.error(e.message); process.exit(2); }
}
