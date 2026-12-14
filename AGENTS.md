# KS-Suite: instructions for AI agents

All rules for this workspace are in [CLAUDE.md](CLAUDE.md). They apply to every AI agent and model working here (Claude, Gemini/Antigravity, Astra, Codex, Qwen, DeepSeek or any other), not only to Claude. Read `CLAUDE.md` in full before changing anything, then the `CLAUDE.md` of the repository you work in (each app repository has its own).

Start of every session: `node scripts/suite-status.mjs --devices`, then read `specs/handoff.md` (writer lock: one writer per repository) and the top of `specs/progress.md`.

Specs live in `specs/` (start at `specs/index.md`). The private architecture is in `../ks-suite-private/` when it is available (its `README.md` explains how to keep it current).
