#!/usr/bin/env python3
"""Poll GitHub Actions for a commit SHA and print failure snippets if any job fails.

Supports either `GITHUB_TOKEN` (direct GitHub API) or an authenticated `gh` CLI.

Usage:
  python3 .agents/skills/github-ci-triage/scripts/ci-status.py samliew/se-electionbot <sha> [--wait]
"""
import http.client
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request

UA = "se-electionbot-ci-triage"
KEYWORDS = (
    "error TS",
    "AssertionError",
    "failing",
    "not ok ",
    "##[error]",
    "Error:",
    "Process completed with exit code",
)


def api(repo, path, token):
    if token:
        url = f"https://api.github.com/repos/{repo}/{path}"
        for attempt in range(4):
            try:
                req = urllib.request.Request(
                    url,
                    headers={
                        "Authorization": f"Bearer {token}",
                        "Accept": "application/vnd.github+json",
                        "User-Agent": UA,
                        "Connection": "close",
                    },
                )
                with urllib.request.urlopen(req, timeout=30) as resp:
                    return json.loads(resp.read().decode("utf-8"))
            except (http.client.IncompleteRead, urllib.error.URLError, TimeoutError):
                if attempt == 3:
                    raise
                time.sleep(2)

    if shutil.which("gh"):
        out = subprocess.check_output(
            ["gh", "api", f"repos/{repo}/{path}"],
            text=True,
        )
        return json.loads(out)

    raise RuntimeError("Either GITHUB_TOKEN or an authenticated `gh` CLI is required.")


def fetch_log_snippet(repo, run_id, job_id, token):
    if token:
        url = f"https://api.github.com/repos/{repo}/actions/jobs/{job_id}/logs"
        proc = subprocess.run(
            [
                "curl", "-sS", "-L", "--retry", "3", "--retry-delay", "2",
                "-A", UA, "-H", "Accept: application/vnd.github+json",
                "-H", f"Authorization: Bearer {token}", url,
            ],
            capture_output=True, text=True, check=False,
        )
        raw = proc.stdout if proc.returncode == 0 else ""
        if proc.returncode != 0:
            return [f"  (failed to download log: curl exit {proc.returncode})"]
    elif shutil.which("gh"):
        proc = subprocess.run(
            ["gh", "run", "view", str(run_id), "--repo", repo, "--job", str(job_id), "--log-failed"],
            capture_output=True, text=True, check=False,
        )
        raw = proc.stdout if proc.returncode == 0 else ""
        if proc.returncode != 0:
            return [f"  (failed to download log via gh: exit {proc.returncode})"]
    else:
        return ["  (no GITHUB_TOKEN or gh CLI available to download logs)"]

    lines = raw.splitlines()
    hits = []
    for i, line in enumerate(lines):
        if any(k in line for k in KEYWORDS):
            start, end = max(0, i - 1), min(len(lines), i + 10)
            hits.extend(f"  L{j+1}: {lines[j]}" for j in range(start, end))
            if len(hits) >= 40:
                break
    return hits or ["  (no matching error lines found)"]


def main():
    if len(sys.argv) < 3:
        print("Usage: ci-status.py <owner/repo> <commit_sha> [--wait]", file=sys.stderr)
        sys.exit(2)

    repo, sha = sys.argv[1], sys.argv[2]
    wait = "--wait" in sys.argv[3:]
    token = os.environ.get("GITHUB_TOKEN", "")

    attempts = 36 if wait else 1
    for _ in range(attempts):
        runs = api(repo, "actions/runs?per_page=10", token).get("workflow_runs", [])
        match = next((r for r in runs if r.get("head_sha", "").startswith(sha)), None)
        if match and (match["status"] == "completed" or not wait):
            run_id = match["id"]
            print(f"RUN {run_id} | {match['status']} | {match.get('conclusion')} | {match['html_url']}")
            jobs = api(repo, f"actions/runs/{run_id}/jobs", token).get("jobs", [])
            failed = []
            for j in jobs:
                print(f"  JOB {j['id']} | {j['name']} | {j['status']} | {j.get('conclusion')}")
                if j.get("conclusion") == "failure":
                    failed.append(j)
            for j in failed:
                print(f"--- Failure snippet: {j['name']} ({j['id']}) ---")
                for line in fetch_log_snippet(repo, run_id, j["id"], token):
                    print(line)
            sys.exit(0 if match.get("conclusion") == "success" else 1)
        if not wait:
            print(f"No workflow run found yet for {sha[:12]}")
            sys.exit(1)
        time.sleep(10)

    print(f"Timed out waiting for CI run on {sha[:12]}", file=sys.stderr)
    sys.exit(1)


if __name__ == "__main__":
    main()
