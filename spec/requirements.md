# Requirements

## Product Scope

`se-electionbot` is a Stack Exchange chat bot and companion web dashboard designed to assist users, moderators, and room owners during Stack Exchange network moderator elections.

## Functional Requirements

### 1. Public Election Q&A (Chat Room)
The bot monitors the configured election chat room (`CHAT_ROOM_ID` on `CHAT_DOMAIN`) and answers questions on:
- **General election info**: What an election is, how it works, election type, election page link, nomination comments link, schedule, status, next phase countdown, end time, open positions, and visitor counts.
- **Candidate score & badges**: How candidate score is calculated, personal candidate score & eligibility (`what is my candidate score`), required/moderation/participation/editing badges, and missing badges.
- **Candidates & nominees**: Current nominees, winners/new moderators, running current moderators, why a nomination was removed, how to nominate, and whether current moderators must run.
- **Voting & STV**: Voter eligibility, how to vote, how to decide, voting stats (`how many users voted` with optional `to <timestamp>` in `yyyy-MM-dd`, `yyyy-MM-dd HH-mm-ss`, or ISO8601), Single Transferable Vote, Meek STV, and ballot file links.
- **Moderators & questionnaire**: Moderator responsibilities, pay, current/former moderators, and Nth questionnaire question lookup.
- **Cancellation & misc**: Why elections are cancelled, cancellation likelihood, bot info (`help`, `about`, `alive`, developers, source code — requires @-mention), and optional fun mode (`FUN_MODE`: dice, coin toss, coffee, chess/games).

### 2. Automated Announcements & Room Lifecycle
- Scrape the configured `ELECTION_URL` on `SCRAPE_INTERVAL_MINS` (default `2` min) to detect phase transitions, new nominees, withdrawals, and winners.
- Schedule phase announcements and ending-soon reminders via `node-cron`.
- Post periodic status greetings during low room activity (`LOW_ACTIVITY_CHECK_MINS`, `LOW_ACTIVITY_COUNT_THRESHOLD`).
- Optionally leave the election room after `ELECTION_AFTERPARTY_MINS` once the election ends (`AUTO_LEAVE_ROOM`).
- Optionally autoscale Heroku dynos (`AUTOSCALE_HEROKU`) when tracking an active non-debug election.

### 3. Access-Controlled Commands
- **Privileged (Moderators, Room Owners, `ADMIN_IDS`)** — requires @-mention:
  - Status & moderation: `alive`, `commands`, `greet`, `offtopic [messageId]`, `ignore <userId>`, `mute/timeout/sleep [N]`, `unmute/clear timeout`, `say <message>`, `shutdown/terminate`.
  - Election & info: `announce <[new] nominees|winners>`, `post meta [pretty]`, `voter report from <date> to <date>`, `whois <sitename> mods`.
  - Settings & fun: `fun <on|off>`, `get throttle`, `set throttle <N>`, `get time`, `brew/make coffee`.
- **Developer-only (`DEV_IDS` / `AccessLevel.dev`)** — requires @-mention:
  - Diagnostics & state: `chatroom`, `debug <on|off>`, `verbose <on|off>`, `feedback`, `get/report confirmations`, `get cron`, `test cron`, `get/report modes`, `get rooms`.
  - Room & identity control: `join room`, `leave room`, `impersonate <userId>`, `set access/level <me|userId> <user|admin|dev>`.
  - Election & config control: `rescrape`, `reset election`, `reset elections`, `update election <announcements|badges|moderators>` (confirmation-gated), `set config <env> <value>`, `88 miles/delorean/timetravel to <date>`, and `what is the candidate score for <userRef>` (site ID, `@chatId`, site/chat profile URL).

### 4. Web Dashboard (`src/server/`)
- Serve an Express + Handlebars dashboard on `process.env.PORT || 5000` with public endpoints (`/`, `/ping`, `/health`, `/feedback`, etc. per `publicPaths`) and password-protected operational routes (`/config`, `/say`, `/server`, `/realtime`, `/commands`, etc.) gated by `queryAuth` against `PASSWORD`.
- Support optional self-ping keep-alive (`KEEP_ALIVE`, `SCRIPT_HOSTNAME`).

### 5. Configuration & Deployment
- All array-like env vars use pipe-delimited lists (`A|B|C`); `MAINTAINERS` uses JSON (`{"stackoverflow.com":[]}`).
- Required env vars for live bot operation: `ACCOUNT_EMAIL`, `ACCOUNT_PASSWORD`, `ELECTION_URL` (`STACK_API_KEYS` strongly recommended).
- Deployable to Heroku (`Procfile`, `app.json`, `heroku-deploy.sh`) and tested in GitHub Actions (`nodejs.yml`).
