// @ts-check
/**
 * Compact c8/V8 coverage summary script for se-electionbot.
 * Runs `npx c8 --reporter=text mocha` (or reads a captured log file) and prints the aggregate
 * coverage row plus the lowest-branch and lowest-function files.
 *
 * Usage:
 *   node .agents/skills/se-electionbot-dev/scripts/coverage-summary.mjs [--from-file /tmp/cov.txt] [--top 10]
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const args = process.argv.slice(2);
const fromIdx = args.indexOf('--from-file');
const fromFile = fromIdx >= 0 ? args[fromIdx + 1] : null;
const topIdx = args.indexOf('--top');
const topN = topIdx >= 0 ? Math.max(1, Number(args[topIdx + 1]) || 10) : 10;
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

let raw;
if (fromFile) {
    raw = readFileSync(fromFile, 'utf8');
} else {
    const res = spawnSync(npxCmd, ['c8', '--reporter=text', 'mocha'], {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        shell: false,
    });
    raw = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
    if (res.status !== 0) {
        console.error(raw.split(/\r?\n/).slice(-35).join('\n'));
        process.exit(res.status ?? 1);
    }
}

/** @type {Array<{ file: string, stmts: number, branch: number, func: number, lines: number }>} */
const rows = [];
let allFilesLine = '';
/** @type {string[]} */
const totals = [];

for (const line of raw.split(/\r?\n/)) {
    if (/\b(passing|failing|pending)\b/.test(line) && /^\s*\d+\s+(passing|failing|pending)/.test(line)) {
        totals.push(line.trim());
    }
    if (/^All files\s+\|/.test(line.trim())) {
        allFilesLine = line.trim();
        continue;
    }
    const m = line.match(/^\s*([\w./-]+\.(?:js|ts))\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)\s+\|/);
    if (m) {
        rows.push({
            file: m[1],
            stmts: Number(m[2]),
            branch: Number(m[3]),
            func: Number(m[4]),
            lines: Number(m[5]),
        });
    }
}

if (totals.length > 0) console.log(totals.join(' | '));
if (allFilesLine) console.log(allFilesLine);

console.log(`\nLowest ${topN} Branch %:`);
for (const r of [...rows].sort((a, b) => a.branch - b.branch).slice(0, topN)) {
    console.log(
        `  ${r.file.padEnd(36)} L:${r.lines.toFixed(2).padStart(6)}  B:${r.branch.toFixed(2).padStart(6)}  F:${r.func.toFixed(2).padStart(6)}`
    );
}

console.log(`\nLowest ${topN} Func %:`);
for (const r of [...rows].sort((a, b) => a.func - b.func).slice(0, topN)) {
    console.log(
        `  ${r.file.padEnd(36)} L:${r.lines.toFixed(2).padStart(6)}  B:${r.branch.toFixed(2).padStart(6)}  F:${r.func.toFixed(2).padStart(6)}`
    );
}
