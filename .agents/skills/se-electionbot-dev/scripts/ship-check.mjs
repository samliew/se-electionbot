// @ts-check
/**
 * Compact one-shot verification runner for agents.
 * Collapses invariants, typecheck, build, and optional Mocha tests into a concise summary
 * to avoid dumping verbose logs into agent context.
 *
 * Usage:
 *   node .agents/skills/se-electionbot-dev/scripts/ship-check.mjs [--test <path>] [--unit] [--full-ci]
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const args = process.argv.slice(2);
const fullCi = args.includes('--full-ci');
const unitOnly = args.includes('--unit');
const testIdx = args.indexOf('--test');
const singleTest = testIdx >= 0 ? args[testIdx + 1] : null;
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

/**
 * @param {string} label
 * @param {string} cmd
 * @param {string[]} cmdArgs
 */
function runStep(label, cmd, cmdArgs) {
    const start = Date.now();
    const res = spawnSync(cmd, cmdArgs, {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
        shell: false,
    });
    const ms = Date.now() - start;
    if (res.status !== 0) {
        console.error(`FAIL ${label} (${ms}ms)`);
        const combined = `${res.stdout ?? ''}\n${res.stderr ?? ''}`.trim();
        const tail = combined.split(/\r?\n/).slice(-40).join('\n');
        console.error(tail);
        process.exit(res.status ?? 1);
    }
    console.log(`PASS ${label} (${ms}ms)`);
    return res.stdout ?? '';
}

runStep('check:invariants', npmCmd, ['run', 'check:invariants']);
runStep('typecheck:all', npmCmd, ['run', 'typecheck:all']);
runStep('build', npmCmd, ['run', 'build']);

if (singleTest) {
    const out = runStep(`mocha:${singleTest}`, npxCmd, ['mocha', singleTest]);
    const summary = out.split(/\r?\n/).filter((l) => /\b(passing|failing|pending)\b/.test(l));
    if (summary.length > 0) console.log(summary.map((s) => s.trim()).join(' | '));
} else if (unitOnly) {
    const out = runStep('test:unit', npxCmd, ['mocha', 'test/unit/**/*.js']);
    const summary = out.split(/\r?\n/).filter((l) => /\b(passing|failing|pending)\b/.test(l));
    if (summary.length > 0) console.log(summary.map((s) => s.trim()).join(' | '));
} else if (fullCi) {
    const out = runStep('mocha', npxCmd, ['mocha']);
    const summary = out.split(/\r?\n/).filter((l) => /\b(passing|failing|pending)\b/.test(l));
    if (summary.length > 0) console.log(summary.map((s) => s.trim()).join(' | '));
}

console.log('ALL CHECKS PASSED');
