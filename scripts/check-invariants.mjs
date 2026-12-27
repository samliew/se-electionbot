// @ts-check
/**
 * Deterministic repository invariant checker run in `npm run ci`.
 * Enforces documentation token budgets, skill budgets, required workflow files,
 * and basic subprocess/security hygiene for se-electionbot.
 */
import { execFileSync } from 'node:child_process';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_AGENTS_BYTES = 8 * 1024;
const MAX_CONTEXT_BYTES = 12 * 1024;
const MAX_ARCHITECTURE_BYTES = 12 * 1024;
const MAX_REQUIREMENTS_BYTES = 12 * 1024;
const MAX_RULES_BYTES = 8 * 1024;
const MAX_TASK_BYTES = 8 * 1024;
const MAX_SKILL_BYTES = 6 * 1024;
const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'coverage']);

/** @typedef {{ file: string, line: number, rule: string, message: string, fix: string }} InvariantIssue */

/**
 * Recursively collects files under `dir` matching `predicate`.
 *
 * @param {string} dir
 * @param {(relPath: string) => boolean} predicate
 * @returns {Promise<string[]>}
 */
async function collectFiles(dir, predicate) {
    /** @type {string[]} */
    const out = [];
    let entries;
    try {
        entries = await readdir(dir, { withFileTypes: true });
    } catch {
        return out;
    }
    for (const entry of entries) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            out.push(...(await collectFiles(full, predicate)));
        } else if (entry.isFile()) {
            const rel = path.relative(ROOT, full).replace(/\\/g, '/');
            if (predicate(rel)) out.push(rel);
        }
    }
    return out;
}

/**
 * Checks that a file exists and stays within its byte budget.
 *
 * @param {string} relPath
 * @param {number} maxBytes
 * @param {InvariantIssue[]} issues
 */
async function checkDocBudget(relPath, maxBytes, issues) {
    const full = path.join(ROOT, relPath);
    try {
        const info = await stat(full);
        if (info.size > maxBytes) {
            issues.push({
                file: relPath,
                line: 1,
                rule: 'doc-size-budget',
                message: `File size ${info.size} bytes exceeds budget of ${maxBytes} bytes.`,
                fix: `Trim or archive older entries from ${relPath} into spec/archive/ or spec/done/.`,
            });
        }
    } catch {
        issues.push({
            file: relPath,
            line: 1,
            rule: 'required-doc-missing',
            message: `Required workflow/spec file is missing.`,
            fix: `Restore ${relPath}.`,
        });
    }
}

/**
 * Runs all deterministic invariants and returns any issues found.
 *
 * @returns {Promise<InvariantIssue[]>}
 */
export async function checkInvariants() {
    /** @type {InvariantIssue[]} */
    const issues = [];

    // 1. Documentation token/size budgets
    await checkDocBudget('AGENTS.md', MAX_AGENTS_BYTES, issues);
    await checkDocBudget('spec/architecture.md', MAX_ARCHITECTURE_BYTES, issues);
    await checkDocBudget('spec/requirements.md', MAX_REQUIREMENTS_BYTES, issues);
    await checkDocBudget('spec/rules.md', MAX_RULES_BYTES, issues);
    await checkDocBudget('spec/task.md', MAX_TASK_BYTES, issues);
    await checkDocBudget('spec/context.md', MAX_CONTEXT_BYTES, issues);

    // 2. Skill file size budgets and frontmatter check
    const skillFiles = await collectFiles(
        path.join(ROOT, '.agents', 'skills'),
        (rel) => rel.endsWith('/SKILL.md'),
    );
    for (const rel of skillFiles) {
        await checkDocBudget(rel, MAX_SKILL_BYTES, issues);
        const content = await readFile(path.join(ROOT, rel), 'utf8');
        if (!content.startsWith('---\n') || !/\nname:\s*\S+/.test(content) || !/\ndescription:\s*\S+/.test(content)) {
            issues.push({
                file: rel,
                line: 1,
                rule: 'skill-frontmatter',
                message: 'Skill SKILL.md must start with YAML frontmatter containing `name` and `description`.',
                fix: `Add valid YAML frontmatter (name, description) at the top of ${rel}.`,
            });
        }
    }

    // 3. Ensure .env is never tracked in git
    try {
        const tracked = execFileSync('git', ['ls-files', '--', '.env', '.env.local', '.env.production'], {
            cwd: ROOT,
            encoding: 'utf8',
        }).trim();
        if (tracked) {
            for (const f of tracked.split(/\r?\n/).filter(Boolean)) {
                issues.push({
                    file: f,
                    line: 1,
                    rule: 'no-tracked-dotenv',
                    message: 'Environment secret file must never be tracked in git.',
                    fix: `Run \`git rm --cached ${f}\` and ensure it is listed in .gitignore.`,
                });
            }
        }
    } catch {
        // Not a git checkout or git unavailable; skip tracked-file check
    }

    // 4. Forbid `shell: true` in src/ and scripts/ subprocess calls
    const codeFiles = [
        ...(await collectFiles(path.join(ROOT, 'src'), (rel) => /\.(m?js|ts)$/.test(rel))),
        ...(await collectFiles(path.join(ROOT, 'scripts'), (rel) => /\.(m?js|ts)$/.test(rel))),
    ];
    for (const rel of codeFiles) {
        if (rel === 'scripts/check-invariants.mjs') continue;
        const lines = (await readFile(path.join(ROOT, rel), 'utf8')).split(/\r?\n/);
        for (let i = 0; i < lines.length; i += 1) {
            const trimmed = lines[i].trim();
            if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue;
            if (/\bshell\s*:\s*true\b/.test(trimmed)) {
                issues.push({
                    file: rel,
                    line: i + 1,
                    rule: 'no-shell-true',
                    message: 'Forbidden `shell: true` in subprocess call.',
                    fix: 'Invoke the executable directly with an explicit argument array and `shell: false`.',
                });
            }
        }
    }

    return issues;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
    const issues = await checkInvariants();
    if (issues.length > 0) {
        console.error(`Invariant check failed with ${issues.length} issue(s):`);
        for (const issue of issues) {
            console.error(`  ${issue.file}:${issue.line} [${issue.rule}] ${issue.message}`);
            console.error(`    Fix: ${issue.fix}`);
        }
        process.exit(1);
    }
    console.log('Invariant check passed (doc budgets, skill frontmatter, dotenv safety, and subprocess hygiene).');
}
