# Architecture

`se-electionbot` is a Node.js ES Module (`"type": "module"`) application combining a Stack Exchange ChatExchange bot (`src/bot/`), an Express + Handlebars operational dashboard (`src/server/`), and shared domain/Meek STV utilities (`src/shared/`). Type checking is performed via TypeScript (`checkJs: true`, `allowJs: true`) over JSDoc-annotated `.js` files (plus `src/bot/env.ts`).

## Runtime Entrypoint & Lifecycle

- **Production entrypoint**: `dist/bot/index.js` (`Procfile`: `web: node dist/bot/index.js`, built via `npm run build`).
- **Development entrypoint**: `npm run dev` (`npm run scss:dev && node --loader ts-node/esm src/bot/index.js`).
- **Build pipeline** (`package.json`):
  1. `rimraf dist`
  2. `tsc --project tsconfig.bot.json` (compiles `src/bot` + `src/shared` into `dist/`)
  3. `npm run copy-files` (`copyup "src/server/**/*" dist/`)
  4. `npm run compile-scss` (`sass` compiles `src/server/static/css/app.scss` into `dist/server/static/css/`)

## Core Modules

### 1. Chat Bot (`src/bot/`)
- **`index.js`**: Bootstraps `BotConfig`, `Election`, `Rescraper`, `Scheduler`, `Announcer`, ChatExchange `Client`, joins the target election room (`CHAT_ROOM_ID`) and optional flight-control room (`CONTROL_ROOM_ID`), attaches message event handlers, starts the Express server (`startServer`), and handles graceful shutdown.
- **`config.js`**: `BotConfig` encapsulates environment variables, runtime flags (`debug`, `verbose`, `fun`, `announcedMetaPost`, `saidElectionEndingSoon`), throttle/activity counters, and runtime overrides (e.g. `set config`).
- **`election.js` & `elections/`**: `Election` scrapes Stack Exchange election pages (using `cheerio` / `jsdom`), tracks phases (`nomination`, `primary`, `election`, `ended`, `cancelled`), nominees (`elections/nominees.js`), moderators (`elections/moderators.js`), chat rooms (`elections/chat.js`), and announcements (`elections/announcements.js`). Includes polite delays between previous-election scrapes.
- **`rescraper.js` & `scheduler.js`**: `Rescraper` periodically re-fetches election state (`SCRAPE_INTERVAL_MINS`); `Scheduler` wraps `node-cron` to trigger phase transitions, reminders, and test cron jobs.
- **`announcement.js` & `activity/index.js`**: `Announcer` posts phase transitions, new nominees, winners, Meta announcements, and low-activity room greetings (`LOW_ACTIVITY_CHECK_MINS`, `LOW_ACTIVITY_COUNT_THRESHOLD`).
- **`commands/`**: `CommandManager` (`commands/index.js`), command definitions (`commands/commands.js`), `AccessLevel` definitions (`commands/access.js`: `user`, `privileged`, `admin`, `dev`), and user abstractions (`commands/user.js`).
- **`guards.js`, `guards/`, & `messages/`**: Regex/intent guards (`guards.js`, `guards/games.js`, `guards/metadata.js`) route chat messages to modular response builders under `src/bot/messages/` (`badges`, `candidates`, `elections`, `games`, `greetings`, `jokes`, `metadata`, `misc`, `moderators`, `phases`, `questionnaire`, `score`, `stv`, `voting`).
- **`api.js` & `score.js`**: Stack Exchange API v2.x client (rotating `STACK_API_KEYS`, caching via `node-cache`, backoff handling) and candidate score / badge eligibility calculator.
- **`queue.js`, `history.js`, `reports.js`, `random.js`, `control/index.js`**: Outbound message queuing/throttling, message history, voter/activity reports, fun/random utilities (including chess via `chess.js`/`js-chess-engine`), and flight-control room coordination.
- **`herokuClient.js`**: Optional Heroku API integration (`heroku-client`) for config sync and dyno autoscaling (`AUTOSCALE_HEROKU`) when tracking active elections.

### 2. Web Dashboard (`src/server/`)
- **`index.js` & `utils.js`**: Express app with `express-handlebars` (`.handlebars` views, partials, layouts, and helpers in `helpers.js`) serving static assets from `src/server/static/` (Bootstrap 5 + custom SCSS).
- **`middleware/queryAuth.js` & `middleware/index.js`**: Redirects to configured `SCRIPT_HOSTNAME` when applicable, allows `publicPaths` without auth, and gates protected routes using constant-time password comparison (`timingSafeEqual` against `PASSWORD` from query string or POST body).
- **Routes (`src/server/routes/`)**:
  - `/` (`home.js`) — Election & bot status overview
  - `/commands` (`commands.js`) — Command reference
  - `/config` (`config.js`) — Runtime config inspection/updates
  - `/feedback` (`feedback.js`) — Feedback form route
  - `/health` (`health.js`) & `/ping` (`ping.js`) — Health check & keep-alive ping
  - `/realtime` (`realtime.js`) — SSE / keep-alive real-time stream
  - `/say` (`say.js`) — Send chat messages from dashboard
  - `/server` (`server.js`) — Server/process diagnostics

### 3. Shared Layer (`src/shared/`)
- **`meek/`**: Meek STV ballot parser (`ballotparser.js`), STV tally engine (`meekstv.js`), and text report formatter (`textreport.js`).
- **`entities/badges.js` & `errors/ApiError.js`**: Stack Exchange badge definitions and typed API error class.
- **`utils/`**: Pure utility modules (`api`, `arrays`, `booleans`, `bot`, `chat`, `dates`, `dom`, `expressions`, `fetch`, `maps`, `markdown`, `objects`, `package`, `scraping`, `server`, `strings`).

## Testing & CI
- **Test runner**: Mocha (`.mocharc.json`, `ts-node/esm` loader, `test/setup.js`, `bail: true`, 5s timeout) with Chai, `chai-as-promised`, Sinon, and `c8` coverage (`.c8rc`).
- **TypeScript configs**: `tsconfig.json` (base `checkJs: true`), `tsconfig.bot.json`, `tsconfig.server.json`, `tsconfig.static.json`, `tsconfig.test.json`.
- **GitHub Actions**:
  - `.github/workflows/nodejs.yml`: Runs `npm ci`, `npm run test`, and `npm run build` on `ubuntu-latest` for every push and PR.
  - `.github/workflows/update.yml`: Weekly scheduled dependency update workflow targeting the `dependencies` branch.
- **Deployment**: Heroku (`Procfile`, `app.json`, `heroku-deploy.sh`, `npm run heroku:all`).
