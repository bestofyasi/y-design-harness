import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { loadPack } from '../load-pack.mjs';

export function reportDir(root) {
  const override = process.env.HARNESS_REPORT_DIR;
  if (override) return resolve(root, override);
  return resolve(root, 'harness-report');
}

export function buildBundle(root) {
  const loaded = loadPack(root);
  const documents = readDocuments(loaded);
  const screenshots = listScreenshots(root, reportDir(root));
  return {
    zeroHistory: true,
    pack: loaded.pack.name ?? relative(root, loaded.packDir),
    documents,
    diff: collectDiff(root),
    screenshots,
  };
}

export function renderPrompt(bundle) {
  const lines = [
    '# Gate 2 fresh-context review',
    '',
    'You have no prior messages, memory, or repository history.',
    'Judge the diff and screenshots only against the three pack documents in this prompt.',
    'Return one JSON object and no other text:',
    '',
    '{',
    '  "verdict": "pass" | "fail",',
    '  "findings": [',
    '    {',
    '      "ruleId": "R5",',
    '      "severity": "error",',
    '      "route": "/book",',
    '      "viewport": 375,',
    '      "issue": "What is wrong",',
    '      "fixHint": "How to fix it"',
    '    }',
    '  ]',
    '}',
    '',
    'Use severity "error", "warning", or "info".',
    'A pass has no error findings. A fail has at least one finding.',
    'Do not invent requirements that are not in the documents below.',
    '',
    `## rules.md`,
    `Path: ${bundle.documents.rules.path}`,
    '',
    bundle.documents.rules.content.trimEnd(),
    '',
    `## ux.md`,
    `Path: ${bundle.documents.ux.path}`,
    '',
    bundle.documents.ux.content.trimEnd(),
    '',
    `## brief.md`,
    `Path: ${bundle.documents.brief.path}`,
    '',
    bundle.documents.brief.content.trimEnd(),
    '',
    '## Diff',
    '',
    bundle.diff.trimEnd(),
    '',
    '## Screenshots',
    '',
  ];
  if (bundle.screenshots.length === 0) {
    lines.push('No rendered screenshots were found. Say so in a finding if the preview routes cannot be judged.');
  } else {
    for (const shot of bundle.screenshots) {
      lines.push(`- ${shot.route} @ ${shot.viewport ?? 'unknown'}: ${shot.path}`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

function readDocuments(loaded) {
  const names = [
    ['rules', loaded.pack.paths?.rules ?? 'rules.md'],
    ['ux', loaded.pack.paths?.ux ?? 'ux.md'],
    ['brief', loaded.pack.paths?.brief ?? 'brief.md'],
  ];
  const documents = {};
  for (const [key, rel] of names) {
    const abs = resolve(loaded.packDir, rel);
    documents[key] = {
      path: toRepoPath(loaded.root, abs),
      content: readFileSync(abs, 'utf8'),
    };
  }
  return documents;
}

export function listScreenshots(root, dir) {
  const folder = resolve(dir, 'screenshots');
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith('.png'))
    .sort()
    .map((name) => {
      const match = name.match(/^(.*)-(\d+)\.png$/);
      const abs = resolve(folder, name);
      return {
        route: match ? match[1] : name.replace(/\.png$/, ''),
        viewport: match ? Number(match[2]) : null,
        path: toRepoPath(root, abs),
      };
    });
}

export function collectDiff(root) {
  const parts = [];
  const unstaged = git(root, ['diff', '--no-ext-diff']);
  const staged = git(root, ['diff', '--cached', '--no-ext-diff']);
  if (unstaged.stdout.trim()) parts.push(`# Unstaged\n${unstaged.stdout.trimEnd()}`);
  if (staged.stdout.trim()) parts.push(`# Staged\n${staged.stdout.trimEnd()}`);

  const bases = [process.env.HARNESS_REVIEW_BASE, 'origin/main', 'main'].filter(Boolean);
  let branchDiff = '';
  let branchError = 'no base ref configured';
  for (const base of bases) {
    const result = git(root, ['diff', `${base}...HEAD`, '--no-ext-diff']);
    if (result.status === 0) {
      branchDiff = result.stdout.trimEnd();
      parts.push(`# Branch (${base}...HEAD)\n${branchDiff || '(no changes)'}`);
      branchError = '';
      break;
    }
    branchError = result.stderr.trim() || result.stdout.trim() || `git diff ${base}...HEAD failed`;
  }
  if (!parts.some((part) => part.startsWith('# Branch'))) {
    parts.push(`# Branch\n(diff unavailable: ${branchError})`);
  }
  return parts.join('\n\n');
}

function git(root, args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

function toRepoPath(root, file) {
  const rel = relative(root, file);
  if (!rel || rel.startsWith('..')) return file.split(sep).join('/');
  return rel.split(sep).join('/');
}
