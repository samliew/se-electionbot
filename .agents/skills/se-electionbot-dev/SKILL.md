---
name: se-electionbot-dev
description: Develop, test, document, and ship changes to Sam's se-electionbot repository. Use when adding or editing bot commands, message guards/builders, election scraping, Meek STV, Express dashboard routes, tests, or documentation, or when preparing commits and pushes to samliew/se-electionbot.
---

# SE ElectionBot Dev

Guide development, pre-push checks, documentation sync, and commit conventions for `samliew/se-electionbot`.

## When to Use

- Adding or editing bot commands (`src/bot/commands/`), message guards (`src/bot/guards.js`), or response builders (`src/bot/messages/`)
- Modifying election scraping (`src/bot/election.js`, `src/bot/rescraper.js`), scheduling (`src/bot/scheduler.js`), Stack Exchange API calls (`src/bot/api.js`), Meek STV (`src/shared/meek/`), or Express dashboard routes/views (`src/server/`)
- Updating `README.md` or `spec/` docs after feature or architectural changes
- Committing and pushing changes to `master` on `samliew/se-electionbot`

## Steps

1. **Locate symbols first in large files.** Before reading files over ~500 lines (`src/bot/election.js`, `src/bot/utils.js`, `src/bot/commands/commands.js`, `src/shared/meek/meekstv.js`, `src/bot/guards.js`, `src/bot/config.js`, `src/bot/api.js`, `src/bot/index.js`, `src/bot/announcement.js`), run `node scripts/find-symbol.mjs <file> [query]`.
2. **Read JSDoc contracts and mocks before authoring code or tests.** Check existing `@typedef` definitions and shared mocks in `test/mocks/` (`bot.js`, `chat.js`, `election.js`, `heroku.js`, `nominee.js`, `user.js`).
3. **Follow the New Command / Message Builder Checklist.** Whenever adding or modifying a command or response:
   - Wire the appropriate `AccessLevel` (`src/bot/commands/access.js`) and confirmation gate if state-mutating.
   - Add or update unit tests in `test/unit/` (keeping them offline and deterministic with `sinon.restore()` in `afterEach`).
   - Update `README.md`, `spec/requirements.md`, and (for structural changes) `spec/architecture.md` in lockstep.
4. **Run local pre-push verification.** Run `node .agents/skills/se-electionbot-dev/scripts/ship-check.mjs --full-ci` (or `npm run ci`) and verify exit code `0`. If you edited `src/server/`, also check `npx tsc --noEmit -p ./tsconfig.server.json`.
5. **Update `spec/context.md` (and `spec/task.md` if applicable).** Keep `spec/context.md` under 12 KB (`npm run check:invariants`).
6. **Commit with the 5-digit sequential prefix.** Run `git fetch origin` first, then run `node .agents/skills/se-electionbot-dev/scripts/next-commit-prefix.mjs` to get the next `00XXX` prefix. Commit and push to `origin master`.
7. **Verify GitHub Actions.** Poll `nodejs.yml` (`Build`) until green before concluding (see `.agents/skills/github-ci-triage/SKILL.md`).

## Gotchas

- **Default branch is `master`**: Push to `origin master` (not `main`).
- **ESM relative extensions**: `"type": "module"` requires explicit `.js` extensions on relative imports.
- **Mocha `bail: true`**: `.mocharc.json` stops on the first failing test and uses `ts-node/esm` with `./test/setup.js`. Always restore Sinon stubs/spies/timers in `afterEach` so earlier tests do not poison later ones.
- **Integration test env vars**: Some tests in `test/integration/` exercise live APIs or require `STACK_API_KEYS` / `HEROKU_API_TOKEN` / `HEROKU_APP_NAME` when running against real endpoints; prefer `npm run test:unit` for fast offline iteration and run full `npm test` before shipping.
- **SCSS & server assets**: `npm run build` compiles TS (`tsconfig.bot.json`), copies `src/server/**/*` into `dist/`, and compiles `src/server/static/css/app.scss` with `sass`. Always run `npm run build` after server/CSS changes.

## Bundled Scripts

- Next 5-digit commit prefix: `node .agents/skills/se-electionbot-dev/scripts/next-commit-prefix.mjs`
- Compact pre-ship check: `node .agents/skills/se-electionbot-dev/scripts/ship-check.mjs [--test <path>] [--full-ci]`
- Compact coverage summary: `node .agents/skills/se-electionbot-dev/scripts/coverage-summary.mjs [--top 10]`
- Deterministic invariant check: `npm run check:invariants`
