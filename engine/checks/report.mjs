import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cell } from '../lib/format.mjs';

export function writeReport(root, payload) {
  const dir = resolve(root, 'harness-report');
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'report.json'), `${JSON.stringify(payload, null, 2)}\n`);
  writeFileSync(resolve(dir, 'report.md'), renderMarkdown(payload));
}

function renderMarkdown(payload) {
  const lines = [
    '# Design harness · Gate 1',
    '',
    `**Result:** ${payload.ok ? 'PASS' : 'FAIL'}`,
    `**Pack:** ${payload.pack}`,
    '',
    '| Check | Result | Detail |',
    '|---|---|---|',
  ];

  for (const row of payload.summary) {
    lines.push(`| ${cell(row.check)} | ${cell(row.result)} | ${cell(row.detail)} |`);
  }

  if (payload.rows.length > 0) {
    const viewports = [...new Set(payload.rows.map((row) => row.viewport))];
    lines.push('', '## Routes', '', `| Route | Path | ${viewports.join(' | ')} |`, `|---|---|${viewports.map(() => '---').join('|')}|`);
    const names = [];
    for (const row of payload.rows) {
      if (!names.includes(row.name)) names.push(row.name);
    }
    for (const name of names) {
      const group = payload.rows.filter((row) => row.name === name);
      const cells = viewports.map((viewport) => {
        const row = group.find((item) => item.viewport === viewport);
        if (!row) return '—';
        const failed = [row.overflow, row.tap, row.primary, row.axe].includes('fail');
        return failed ? 'fail' : 'pass';
      });
      lines.push(`| ${cell(name)} | ${cell(group[0].path)} | ${cells.join(' | ')} |`);
    }
    lines.push('', 'Screenshots are in `harness-report/screenshots/`.');
  }

  lines.push('', '## Violations', '');
  if (payload.violations.length === 0) {
    lines.push('None.');
  } else {
    lines.push('| Rule | Location | Message | Fix |', '|---|---|---|---|');
    for (const item of payload.violations) {
      lines.push(`| ${cell(item.ruleId)} | ${cell(`${item.file}:${item.line}`)} | ${cell(item.message)} | ${cell(item.fixHint)} |`);
    }
  }
  lines.push('');
  return lines.join('\n');
}
