---
name: github-ci-triage
description: Poll GitHub Actions CI runs, download failed job logs reliably, and diagnose Mocha, TypeScript, or build failures for samliew/se-electionbot. Use when checking CI status after pushing to master or triaging failed nodejs.yml or update.yml runs.
---

# GitHub CI Triage

Reliably inspect GitHub Actions runs and extract exact failure lines for `samliew/se-electionbot` (`nodejs.yml` and `update.yml`).

## When to Use

- Polling GitHub Actions (`Build` / `nodejs.yml`) after pushing commits to `origin master`
- Downloading and diagnosing failed CI job logs (`tsc`, `mocha`, `npm run build`, `sass`)
- Checking whether `update.yml` dependency update runs succeeded or failed

## CI Triage Steps

1. **Poll the target commit SHA:**
   - Using `gh` CLI (preferred when authenticated):
     `gh run list --repo samliew/se-electionbot --commit <sha>`
     `gh run watch <run_id> --repo samliew/se-electionbot --exit-status`
   - Or using the bundled script:
     `python3 .agents/skills/github-ci-triage/scripts/ci-status.py samliew/se-electionbot <sha> --wait`
2. **Inspect failed job logs:**
   - With `gh`: `gh run view <run_id> --repo samliew/se-electionbot --log-failed`
   - With `ci-status.py`: automatically prints matching error snippets around `error TS`, `AssertionError`, `failing`, `##[error]`, and non-zero exit codes.
3. **Extract the exact failure:** Check for:
   - TypeScript errors (`error TS...`) from `npm run typecheck:all`
   - Mocha failures (`N failing`, `AssertionError`, `Error: Timeout of 5000ms exceeded`)
   - Build/Sass errors (`npm run build`, `compile-scss`, `copy-files`)
   - Missing or expired CI secrets (`STACK_API_KEYS`, `HEROKU_API_TOKEN`, `HEROKU_APP_NAME`) in integration tests
4. **Fix, pre-check, and re-verify:** Run `node .agents/skills/se-electionbot-dev/scripts/ship-check.mjs --full-ci` locally, commit with the next `00XXX` prefix, push to `origin master`, and re-poll until `nodejs.yml` reaches `conclusion: success`.

## Gotchas

- **Node version drift:** `.github/workflows/nodejs.yml` currently runs Node 22 while `package.json` declares `engines.node >=24.0.0`. Watch for Node 22 vs 24/26 behavior differences (e.g., built-in APIs or ESM loader flags).
- **Mocha `bail: true`:** CI stops at the first failing Mocha test; fix and re-run locally to uncover any subsequent failures before pushing.
- **No secret leakage:** Never print `GITHUB_TOKEN`, `STACK_API_KEYS`, or `HEROKU_API_TOKEN`; clean up any temporary log files immediately after inspection.

## Bundled Scripts

- CI status poller & log snippet extractor: `python3 .agents/skills/github-ci-triage/scripts/ci-status.py samliew/se-electionbot <sha> [--wait]`
