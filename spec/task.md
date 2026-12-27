# Task Tracking & Active Roadmap

Completed implementation plans live in `spec/done/`; archived session logs and historical roadmaps live in `spec/archive/`.

## Active / Queued Work
- [x] **Adopt `local-mcp` Agentic Workflow**: Port and adapt `AGENTS.md`, `spec/` docs, `.agents/skills/` (`se-electionbot-dev`, `github-ci-triage`), `.githooks/`, `.antigravityignore`, `.rgignore`, `scripts/find-symbol.mjs`, and `scripts/check-invariants.mjs` (`00004`).

## Maintenance Backlog
- [ ] **Align CI Node.js versions with `package.json` engines**: `package.json` specifies `"node": ">=24.0.0"` (updated in `00001`), while `.github/workflows/nodejs.yml` still runs on Node `22` and `.github/workflows/update.yml` still runs on Node `18` (and both use `actions/checkout@v3` / `actions/setup-node@v3`).
- [ ] **Include `tsconfig.server.json` in `typecheck:all`**: `package.json`'s `typecheck:all` currently checks `tsconfig.bot.json` and `tsconfig.test.json`, but does not invoke `tsc --noEmit -p ./tsconfig.server.json`. Verify server typecheck cleanliness and consider adding `typecheck:server`.
- [ ] **Avoid logging attempted dashboard passwords in `queryAuth.js`**: `src/server/middleware/queryAuth.js` currently logs `Pass: ${password}` on unauthorized requests; redact or omit the submitted password to prevent credential leakage in Heroku logs.
- [ ] **Handle live-network 403s in `test/integration/api.js` on GitHub Actions**: `getSiteUserIdFromChatStackExchangeId` hits live `chat.stackexchange.com` and receives HTTP `403` on GitHub-hosted runners (`nodejs.yml`), failing CI even when unit tests and typechecks pass.
- [ ] **Consider wiring `npm run check:invariants` into `.github/workflows/nodejs.yml`**: Currently run locally via `npm run ci`, `ship-check.mjs`, and `.githooks/pre-commit`.
