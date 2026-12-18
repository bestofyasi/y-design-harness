import { relative, sep } from 'node:path';

export function toPosix(root, file) {
  if (!file || file.startsWith('preview:') || file.startsWith('pack.json')) return file;
  const rel = relative(root, file);
  if (!rel || rel.startsWith('..')) return file.split(sep).join('/');
  return rel.split(sep).join('/');
}

export function formatViolation(violation) {
  return `[error] ${violation.ruleId} ${violation.file}:${violation.line}\n${violation.message}\nfixHint: ${violation.fixHint}`;
}

export function cell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}
