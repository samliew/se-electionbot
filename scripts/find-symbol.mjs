// @ts-check
/**
 * Lightweight symbol, exported handler, and Express route locator for large JS/TS files.
 * Use before reading files over ~500 lines (`election.js`, `utils.js`, `commands.js`, `meekstv.js`, `guards.js`, etc.).
 *
 * Usage:
 *   node scripts/find-symbol.mjs <file> [query]
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Finds the closing brace line for a block starting at `startIdx`.
 *
 * @param {string[]} lines
 * @param {number} startIdx
 * @returns {number} 1-based end line number
 */
function findBlockEnd(lines, startIdx) {
    let depth = 0;
    let opened = false;
    for (let i = startIdx; i < lines.length; i += 1) {
        const line = lines[i];
        for (let j = 0; j < line.length; j += 1) {
            const ch = line[j];
            if (ch === '{') {
                depth += 1;
                opened = true;
            } else if (ch === '}') {
                depth -= 1;
                if (opened && depth <= 0) return i + 1;
            }
        }
    }
    return Math.min(lines.length, startIdx + 1);
}

/**
 * Scans a JS/TS file for classes, functions, exported arrow functions, class methods, and Express routes.
 *
 * @param {string} filePath
 * @param {string} [query]
 * @returns {Promise<Array<{ kind: string, name: string, start: number, end: number }>>}
 */
export async function findSymbols(filePath, query = '') {
    const absPath = path.resolve(filePath);
    const content = await readFile(absPath, 'utf8');
    const lines = content.split(/\r?\n/);
    const needle = query.trim().toLowerCase();
    /** @type {Array<{ kind: string, name: string, start: number, end: number }>} */
    const results = [];

    let inBlockComment = false;
    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        const trimmed = line.trim();

        if (inBlockComment) {
            if (trimmed.includes('*/')) inBlockComment = false;
            continue;
        }
        if (trimmed.startsWith('/*')) {
            if (!trimmed.includes('*/')) inBlockComment = true;
            continue;
        }
        if (trimmed.startsWith('//') || trimmed.length === 0) {
            continue;
        }

        let kind = '';
        let name = '';

        const classMatch = trimmed.match(/^(?:export\s+(?:default\s+)?)?class\s+([A-Za-z0-9_$]+)/);
        const fnMatch = trimmed.match(/^(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/);
        const arrowMatch = trimmed.match(/^export\s+const\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z0-9_$]+)\s*=>/);
        const methodMatch = line.match(/^ {2,4}(?:static\s+)?(?:async\s+)?(?:get\s+|set\s+)?([A-Za-z_$][A-Za-z0-9_$]*)\s*\([^)]*\)\s*\{/);
        const routeMatch = trimmed.match(/^[A-Za-z0-9_$]+\.(get|post|put|patch|delete|use)\(\s*['"`]([^'"`]+)['"`]/);

        if (classMatch) {
            kind = 'class';
            name = classMatch[1];
        } else if (fnMatch) {
            kind = 'function';
            name = fnMatch[1];
        } else if (arrowMatch) {
            kind = 'const-fn';
            name = arrowMatch[1];
        } else if (methodMatch && !['if', 'for', 'while', 'switch', 'catch', 'return', 'else'].includes(methodMatch[1])) {
            kind = 'method';
            name = methodMatch[1];
        } else if (routeMatch) {
            kind = 'route';
            name = `${routeMatch[1].toUpperCase()} ${routeMatch[2]}`;
        }

        if (!kind) continue;
        if (needle && !name.toLowerCase().includes(needle) && !kind.includes(needle)) continue;

        const end = findBlockEnd(lines, i);
        results.push({ kind, name, start: i + 1, end });
    }

    return results;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
    const [, , fileArg, queryArg = ''] = process.argv;
    if (!fileArg) {
        console.error('Usage: node scripts/find-symbol.mjs <file> [query]');
        process.exit(2);
    }
    const matches = await findSymbols(fileArg, queryArg);
    if (matches.length === 0) {
        console.log(`No symbols matching "${queryArg}" in ${fileArg}.`);
        process.exit(0);
    }
    for (const m of matches) {
        console.log(`${m.kind.padEnd(9)} ${m.name.padEnd(42)} L${m.start}-${m.end}`);
    }
}
