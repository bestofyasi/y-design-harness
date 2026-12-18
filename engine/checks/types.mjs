import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

export function runTypecheck(root) {
  const tsc = resolve(root, 'node_modules/typescript/bin/tsc');
  const result = spawnSync(process.execPath, [tsc, '--noEmit'], {
    cwd: root,
    encoding: 'utf8',
  });
  if (result.status === 0) return [];

  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
  const violations = [];
  const re = /^(.+)\((\d+),\d+\): error TS\d+: (.+)$/gm;
  for (const match of output.matchAll(re)) {
    violations.push({
      ruleId: 'typescript',
      severity: 'error',
      file: match[1].replaceAll('\\', '/'),
      line: Number(match[2]),
      message: match[3],
      fixHint: 'Fix this TypeScript error so `tsc --noEmit` passes.',
    });
  }
  if (violations.length === 0) {
    violations.push({
      ruleId: 'typescript',
      severity: 'error',
      file: 'tsconfig.json',
      line: 1,
      message: output || 'tsc --noEmit failed.',
      fixHint: 'Fix this TypeScript error so `tsc --noEmit` passes.',
    });
  }
  return violations;
}
