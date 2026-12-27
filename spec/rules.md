# Coding Standards & Security Guardrails

Automated invariants (doc size caps, skill frontmatter, `.env` tracking safety, and forbidden `shell: true`) are enforced by `npm run check:invariants`. Type safety is enforced by `npm run typecheck:all` (`tsc --noEmit` on `tsconfig.bot.json` and `tsconfig.test.json`), and commit prefix format (`00XXX `) is enforced by `.githooks/commit-msg`.

## 1. Architecture, Style & Type Safety
- **ES Modules**: Use native ES Modules (`import`/`export`, `"type": "module"`). Always include explicit `.js` file extensions on relative ESM imports.
- **JSDoc + TypeScript checking**: `tsconfig.json` enables `checkJs: true`, `allowJs: true`, `strictNullChecks: true`, and `noUnusedLocals: true`. Document exported functions, classes, and complex payloads with JSDoc (`@param`, `@returns`, `@type`, `@typedef`) so `npm run typecheck:all` (and `tsconfig.server.json` when editing `src/server/`) stays clean.
- **Minimal dependencies**: Prefer Node.js built-ins and existing packages over adding new runtime dependencies. Justify any new dependency before installing.
- **Build parity**: Changes under `src/server/static/css/*.scss` or `src/server/` must be verified with `npm run build` so `dist/` compilation, file copying (`copy-files`), and `sass` compilation all succeed.
- **Testing conventions**:
  - Place unit tests in `test/unit/` (mirroring `src/`) and integration tests in `test/integration/`.
  - Reuse shared mocks in `test/mocks/` (`bot.js`, `chat.js`, `election.js`, `heroku.js`, `nominee.js`, `user.js`) instead of duplicating ad-hoc stubs.
  - Keep unit tests deterministic and offline — never depend on live Stack Exchange or Heroku responses in `test/unit/`.
  - Clean up Sinon stubs/spies/fake timers (`sinon.restore()`) in `afterEach` hooks so tests do not leak state across Mocha suites (`bail: true`).
- **Documentation sync**: When adding or changing bot commands, message guards, env vars, or Express routes, update `README.md` alongside `spec/architecture.md` and `spec/requirements.md` as appropriate.

## 2. Security & Operational Guardrails (Non-Negotiable)
- **Zero secret commits**: Never commit `.env`, `.env.local`, or hardcoded credentials (`ACCOUNT_EMAIL`, `ACCOUNT_PASSWORD`, `STACK_API_KEYS`, `HEROKU_API_TOKEN`, `PASSWORD`). Keep `.env.example` placeholder-only.
- **Zero secret leakage in logs/chat**: Never echo secrets (`ACCOUNT_PASSWORD`, `HEROKU_API_TOKEN`, `STACK_API_KEYS`, `PASSWORD`) into chat messages, error responses, or new log statements.
- **Constant-time dashboard auth**: Keep protected Express dashboard routes behind `queryAuth` (`src/server/middleware/queryAuth.js`) using `timingSafeEqual` (`src/server/middleware/utils.js`). Do not expand `publicPaths` without an explicit requirement.
- **Command access control**: Enforce `AccessLevel` checks (`src/bot/commands/access.js`) and confirmation gates on destructive or state-mutating commands (`shutdown`, `reset election`, `update election`, `set config`, `set access`, `impersonate`). Never weaken privilege checks.
- **HTML & Markdown sanitization**: Keep user-supplied or scraped HTML/Markdown sanitized (`sanitize-html`, `html-entities`, `src/shared/utils/markdown.js`) before rendering in dashboard views or echoing to chat.
- **Stack Exchange API & scraping etiquette**: Always honor API `backoff` fields, caching (`node-cache`), throttle intervals (`THROTTLE_SECS`), and inter-scrape delays (`src/bot/election.js`) to avoid rate-limiting or IP bans.
- **No shell injection**: Avoid `child_process` calls with `shell: true`; invoke executables with explicit argument arrays and `shell: false`.
- **Heroku safety**: Guard all Heroku API calls (`src/bot/herokuClient.js`) behind configured `HEROKU_API_TOKEN` / `HEROKU_APP_NAME` and `AUTOSCALE_HEROKU` / `!DEBUG` checks so local/test runs never mutate production dynos.
