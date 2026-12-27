# Session Context (Rolling)

Keep under 12 KB (`npm run check:invariants`). When approaching the cap, archive older entries into `spec/archive/`.

## Recent Sessions

- **`00001` (2026-12-18 — Node.js Engine Bump)**: Updated `package.json` `engines.node` to `>=24.0.0`, refreshed `package-lock.json`, and updated `.vscode/settings.json` and `src/server/utils.js`.
- **`00002` (2026-12-18 — TypeScript Check Fixes)**: Resolved TypeScript `checkJs` errors in `src/server/utils.js` and `src/shared/utils/expressions.js`.
- **`00003` (2026-12-18 — Node.js 26 Build & Test Fixes)**: Fixed build and Mocha test compatibility issues for Node.js 26 across `src/bot/commands/commands.js`, `src/bot/election.js`, `src/bot/index.js`, `src/bot/messages/moderators.js`, `src/bot/utils.js`, `src/shared/utils/chat.js`, `src/shared/utils/markdown.js`, and `package.json`/`package-lock.json`.
- **`00004`–`00005` (2026-12-27 — Adopt Agentic Workflow from `local-mcp`)**: Added `AGENTS.md`, populated `spec/` (`architecture.md`, `requirements.md`, `rules.md`, `task.md`, `context.md`), added adapted `.agents/skills/` (`se-electionbot-dev` + `next-commit-prefix.mjs`/`ship-check.mjs`/`coverage-summary.mjs`, `github-ci-triage` + `ci-status.py`), `.githooks/` (`commit-msg`, `pre-commit`), `.antigravityignore`, `.rgignore`, `scripts/find-symbol.mjs`, `scripts/check-invariants.mjs`, and `check:invariants` + `ci` scripts in `package.json`.
- **`00006` (2026-12-27 — Run Unit Tests & Invariants in CI)**: Updated `.github/workflows/nodejs.yml` to run `check:invariants`, `typecheck:all`, `test:unit`, and `build` on push/PR, gating live `test:integration` (blocked by Cloudflare `403` on GitHub-hosted runners) behind manual `workflow_dispatch`.
