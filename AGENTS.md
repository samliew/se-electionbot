# Stack Exchange ElectionBot Agent Guide

**`se-electionbot`** — Node.js ESM chatbot and Express + Handlebars dashboard for Stack Exchange network moderator election chat rooms. Tracks election pages via scraping + Stack Exchange API, answers election/badge/candidate/voting/STV questions, schedules phase/inactivity announcements, and deploys to Heroku.

## Commands

- Compact pre-ship check (invariants, typecheck, build; add `--full-ci` or `--test <path>`): `node .agents/skills/se-electionbot-dev/scripts/ship-check.mjs`
- Symbol/method/route line locator (use before reading files >500 lines): `node scripts/find-symbol.mjs <file> [query]`
- Compact coverage summary: `node .agents/skills/se-electionbot-dev/scripts/coverage-summary.mjs`
- Next 5-digit commit prefix: `node .agents/skills/se-electionbot-dev/scripts/next-commit-prefix.mjs`
- Standard npm scripts: `npm run ci`, `npm test`, `npm run test:unit`, `npm run test:integration`, `npm run typecheck:all`, `npm run build`, `npm run coverage`, `npm run check:invariants`

## On-Demand Context Index

Do **not** load all of `spec/` upfront. Read only what matches your task:

| When touching... | Read / Use |
| --- | --- |
| Files over ~500 lines (`src/bot/election.js`, `src/bot/utils.js`, `src/bot/commands/commands.js`, `src/shared/meek/meekstv.js`, `src/bot/guards.js`, `src/bot/config.js`, `src/bot/api.js`, `src/bot/index.js`, `src/bot/announcement.js`) | Run `node scripts/find-symbol.mjs <file> [query]` before reading whole files |
| Bot lifecycle, scraping, scheduler, Express server, or Meek STV | `spec/architecture.md` (update only for structural changes) |
| Coding standards, TypeScript/JSDoc rules, auth & scraping guardrails | `spec/rules.md` |
| Bot commands, Q&A topics, env vars, or dashboard requirements | `spec/requirements.md` |
| Active roadmap, maintenance items, or multi-step planning | `spec/task.md` (completed history in `spec/archive/` or `spec/done/`) |
| Recent session history | `spec/context.md` (rolling `<12 KB`; older history in `spec/archive/`) |
| Developing, testing, documenting, or shipping changes | `.agents/skills/se-electionbot-dev/SKILL.md` |
| CI debugging / polling (`nodejs.yml`, `update.yml`) | `.agents/skills/github-ci-triage/SKILL.md` |

## Repository Map

- `src/bot/` — ChatExchange bot entrypoint (`index.js`), `Election` scraper/model (`election.js`), `BotConfig` (`config.js`), `CommandManager` & commands (`commands/`), message guards (`guards.js`, `guards/`), message builders (`messages/`), `Announcer` (`announcement.js`), `Rescraper` (`rescraper.js`), `Scheduler` (`scheduler.js`), `Api` (`api.js`), candidate scoring (`score.js`), Heroku autoscaling/config (`herokuClient.js`)
- `src/server/` — Express + Handlebars web dashboard (`index.js`), query/body password auth middleware (`middleware/queryAuth.js`), routes (`/`, `/commands`, `/config`, `/feedback`, `/health`, `/ping`, `/realtime`, `/say`, `/server`), views (`views/`), static SCSS/assets (`static/`)
- `src/shared/` — Shared utilities (`utils/`), Meek STV ballot parser & counter (`meek/`), badge entities (`entities/`), custom errors (`errors/`)
- `test/` — Mocha + Chai + Sinon unit (`test/unit/`) and integration (`test/integration/`) suites, shared mocks (`test/mocks/`), global setup (`test/setup.js`), `c8` coverage (`.c8rc`)
- `scripts/` — `check-invariants.mjs`, `find-symbol.mjs`
- `.github/workflows/` — `nodejs.yml` (CI build + test on `ubuntu-latest`), `update.yml` (weekly dependency updates)
- `.githooks/` — Opt-in hooks (`pre-commit`, `commit-msg`; enable with `git config core.hooksPath .githooks`)

## Non-Negotiable Rules (Not Fully Caught by CI)

- **Scope & minimal dependencies**: Modify only files inside this repo. Avoid adding new runtime dependencies unless justified.
- **No silent bypasses**: Never disable `checkJs` / `tsc --noEmit` checks, `queryAuth` protection, command access-level guards, or invariant checks. If a check fails 5 times consecutively, stop, log diagnostics in `spec/context.md`, and yield.
- **Typecheck parity**: The repo uses JavaScript ESM (`"type": "module"`) with JSDoc types checked by TypeScript (`tsconfig.bot.json`, `tsconfig.test.json`, `tsconfig.server.json`). Run `npm run typecheck:all` after edits and keep JSDoc annotations accurate.
- **Test & mock hygiene**: Integration tests under `test/integration/` may call live Stack Exchange / Heroku endpoints when env vars are set; prefer `test/mocks/` for unit tests and never hardcode real credentials or API keys.
- **Scraping & API etiquette**: Respect Stack Exchange API backoff/throttling (`src/bot/api.js`, `src/bot/utils.js`) and delays between election page scrapes (`src/bot/election.js`) so the bot is never rate-limited or IP-banned.
- **Secret isolation**: Never commit `.env` files or log/echo `ACCOUNT_PASSWORD`, `HEROKU_API_TOKEN`, `STACK_API_KEYS`, or dashboard `PASSWORD` in new code or CI output.
- **Docs & README sync**: Keep `README.md`, `spec/architecture.md`, and `spec/requirements.md` in sync when adding/removing commands, env vars, or routes, and keep doc files within `check:invariants` byte budgets.
- **Commits & push**: Use the next 5-digit sequential prefix (`node .agents/skills/se-electionbot-dev/scripts/next-commit-prefix.mjs`). Sub-agents must never commit. Push verified changes (`npm run ci` exit `0`) to `origin master` unless told otherwise, then poll GitHub Actions (`nodejs.yml`) until green.
