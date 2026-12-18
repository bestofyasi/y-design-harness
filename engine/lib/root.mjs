import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function findRoot(start = process.cwd()) {
  let dir = resolve(start);
  while (true) {
    if (existsSync(resolve(dir, 'harness.config.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error('harness.config.json not found. Run commands from the repository root.');
    }
    dir = parent;
  }
}
