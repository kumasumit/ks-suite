# KS-Suite: instructions for AI agents

All rules for this workspace are in [CLAUDE.md](CLAUDE.md). They apply to every AI agent and model working here (Claude, Gemini/Antigravity, Astra, Codex, Qwen, DeepSeek or any other), not only to Claude. Read `CLAUDE.md` in full before changing anything, then the `CLAUDE.md` of the repository you work in (each app repository has its own).

Start of every session: `node scripts/suite-status.mjs --devices`, then read `specs/handoff.md` (the writer table: one writer per repository, by provider and session, and the device holders; a role moves only by an explicit transfer, never because a session went quiet or ran out of quota) and the top of `specs/progress.md`.

Specs live in `specs/` (start at `specs/index.md`). The private architecture is in `../ks-suite-private/` when it is available (its `README.md` explains how to keep it current).
