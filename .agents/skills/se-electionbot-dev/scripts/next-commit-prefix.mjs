// @ts-check
/**
 * Prints the next 5-digit sequential commit prefix (e.g. "00004") by scanning
 * recent commit subjects on HEAD (and origin/master if available).
 */
import { execFileSync } from 'node:child_process';

let max = 0;
for (const ref of ['HEAD', 'origin/master']) {
    try {
        const log = execFileSync('git', ['log', ref, '-n', '30', '--format=%s'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        });
        for (const line of log.split(/\r?\n/)) {
            const m = line.match(/^(\d{5})\s+/);
            if (m) max = Math.max(max, Number(m[1]));
        }
    } catch {
        // Ref may not exist in shallow/detached checkouts
    }
}

console.log(String(max + 1).padStart(5, '0'));
