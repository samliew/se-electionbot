# Task Tracking & Active Roadmap

Completed implementation plans live in `spec/done/`; archived session logs and historical roadmaps live in `spec/archive/`.

## Active / Queued Work
- [x] **Adopt `local-mcp` Agentic Workflow**: Port and adapt `AGENTS.md`, `spec/` docs, `.agents/skills/` (`se-electionbot-dev`, `github-ci-triage`), `.githooks/`, `.antigravityignore`, `.rgignore`, `scripts/find-symbol.mjs`, and `scripts/check-invariants.mjs` (`00004`).

## Maintenance Backlog
- [ ] **Align CI Node.js versions with `package.json` engines**: `package.json` specifies `"node": ">=24.0.0"` (updated in `00001`), while `.github/workflows/nodejs.yml` still runs on Node `22` and `.github/workflows/update.yml` still runs on Node `18` (and both use `actions/checkout@v3` / `actions/setup-node@v3`).
- [ ] **Include `tsconfig.server.json` in `typecheck:all`**: `package.json`'s `typecheck:all` currently checks `tsconfig.bot.json` and `tsconfig.test.json`, but does not invoke `tsc --noEmit -p ./tsconfig.server.json`. Verify server typecheck cleanliness and consider adding `typecheck:server`.
- [ ] **Avoid logging attempted dashboard passwords in `queryAuth.js`**: `src/server/middleware/queryAuth.js` currently logs `Pass: ${password}` on unauthorized requests; redact or omit the submitted password to prevent credential leakage in Heroku logs.
- [x] **Handle live-network 403s in `test/integration/api.js` on GitHub Actions**: Updated `.github/workflows/nodejs.yml` to run `check:invariants`, `typecheck:all`, `test:unit`, and `build` on push/PR, with live `test:integration` gated behind manual `workflow_dispatch` (`00006`).
- [x] **Wire `npm run check:invariants` into `.github/workflows/nodejs.yml`**: Added `Check invariants` step to `nodejs.yml` (`00006`).
