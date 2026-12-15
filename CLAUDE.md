@AGENTS.md

# Claude Code Adapter (`CLAUDE.md`)

- **Session start:** Run `node scripts/suite-status.mjs --devices` and read `specs/handoff.md` + top of `specs/progress.md` before writing anything.
- **Target-aware routing (Opus 5.5 orchestrator only):** Read [suite-registry.json](suite-registry.json) (or `.claude/targets.json` in child repos) and spawn **only** `.claude/agents/<role>-agent.md` workers matching affected platforms (`model: sonnet`, no `Agent` tool). Narrow to 1 worker when a task targets 1 platform (unless `ks-utility` changed).
- **Background & device efficiency:** Run `./scripts/quiet-build.sh` for every Gradle/Cargo build. Use headless AVDs (`scripts/test-android-bg.sh`) and XML/ARIA inspection; PNG screenshots only on failure or explicit visual gates. Acquire `scripts/ks-lock.sh --device <name>` before any physical device use.
- **MCP & skills:** Attach mobile/desktop/Playwright MCP tools only in matching workers and lazy-load `skills/<platform>-dev/SKILL.md` only when invoked.
- **Graphify:** Use `graphify` only when `graphify-out/graph.json` exists in a repo; `.claude/settings.json` hooks no-op otherwise. Never commit `graphify-out/`.
