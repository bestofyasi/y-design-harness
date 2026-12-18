import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { normalizeReview, validateReview } from '../engine/reviewer/schema.mjs';
import { emptyState, gateState, recordVerdict } from '../engine/reviewer/state.mjs';

const root = resolve(import.meta.dirname, '..');
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

function run(args, env = {}) {
  const result = spawnSync(process.execPath, ['engine/cli.mjs', ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ''}\n${result.stderr ?? ''}`,
  };
}

function packStatus() {
  const result = spawnSync('git', ['status', '--porcelain', '--', 'packs'], { cwd: root, encoding: 'utf8' });
  return result.stdout;
}

test('review --dry-run builds a zero-history bundle', () => {
  mkdirSync(resolve(root, 'harness-report/screenshots'), { recursive: true });
  writeFileSync(resolve(root, 'harness-report/screenshots/review-probe-375.png'), PNG);
  writeFileSync(resolve(root, 'harness-report/screenshots/review-probe-768.png'), PNG);
  writeFileSync(resolve(root, 'harness-report/screenshots/review-probe-1440.png'), PNG);

  const result = run(['review', '--dry-run']);
  assert.equal(result.status, 0, result.output);

  const bundle = JSON.parse(readFileSync(resolve(root, 'harness-report/review-bundle.json'), 'utf8'));
  const prompt = readFileSync(resolve(root, 'harness-report/review-prompt.md'), 'utf8');
  assert.equal(bundle.zeroHistory, true);
  assert.deepEqual(Object.keys(bundle.documents).sort(), ['brief', 'rules', 'ux']);
  assert.match(bundle.documents.rules.content, /Accent colour on primary action only/);
  assert.match(bundle.documents.rules.path, /rules\.md$/);
  assert.match(bundle.documents.ux.content, /R-UX1/);
  assert.match(bundle.documents.ux.path, /ux\.md$/);
  assert.match(bundle.documents.brief.content, /Job to be done/);
  assert.match(bundle.documents.brief.path, /brief\.md$/);
  assert.equal(typeof bundle.diff, 'string');
  assert.ok(bundle.diff.length > 0);
  const probe = bundle.screenshots.find((shot) => shot.path.endsWith('review-probe-375.png'));
  assert.ok(probe, JSON.stringify(bundle.screenshots));
  assert.equal(probe.viewport, 375);
  assert.ok(bundle.screenshots.some((shot) => shot.viewport === 768));
  assert.ok(bundle.screenshots.some((shot) => shot.viewport === 1440));

  const documents = prompt.split('## Diff')[0];
  assert.match(documents, /## rules.md/);
  assert.match(documents, /## ux.md/);
  assert.match(documents, /## brief.md/);
  assert.match(documents, /Accent colour on primary action only/);
  assert.match(documents, /R-UX1/);
  assert.match(documents, /Job to be done/);
  assert.match(prompt, /## Diff/);
  assert.match(prompt, /review-probe-375\.png/);
  assert.match(prompt, /no prior messages/);
  assert.doesNotMatch(documents, /## DESIGN.md/);
  assert.doesNotMatch(documents, /## tokens.json/);
});

test('review schema accepts pass and fail payloads', () => {
  const pass = validateReview({ verdict: 'pass', findings: [] });
  assert.equal(pass.ok, true);
  const warning = validateReview({
    verdict: 'pass',
    findings: [
      {
        ruleId: 'R6',
        severity: 'warning',
        route: '/',
        viewport: 768,
        issue: 'Status colour is paired with text.',
        fixHint: 'Keep the text label.',
      },
    ],
  });
  assert.equal(warning.ok, true);

  const fail = validateReview({
    verdict: 'fail',
    findings: [
      {
        ruleId: 'R5',
        severity: 'error',
        route: '/book',
        viewport: '375',
        issue: 'Empty state is missing.',
        fixHint: 'Add EmptyState with one recovery action.',
      },
    ],
  });
  assert.equal(fail.ok, true);
  assert.equal(normalizeReview(fail.ok ? {
    verdict: 'fail',
    findings: [
      {
        ruleId: 'R5',
        severity: 'error',
        route: '/book',
        viewport: '375',
        issue: 'Empty state is missing.',
        fixHint: 'Add EmptyState with one recovery action.',
      },
    ],
  } : null).findings[0].viewport, 375);

  assert.equal(validateReview({ verdict: 'maybe', findings: [] }).ok, false);
  assert.equal(validateReview({ verdict: 'fail', findings: [] }).ok, false);
  assert.equal(
    validateReview({
      verdict: 'pass',
      findings: [{ ruleId: 'R1', severity: 'error', route: '/', viewport: 1440, issue: 'x', fixHint: 'y' }],
    }).ok,
    false,
  );
});

test('review retry cap stops after two failed reviews', () => {
  let state = emptyState();
  state = recordVerdict(state, 'fail', 1);
  assert.equal(state.retriesUsed, 1);
  assert.equal(state.escalated, false);
  assert.equal(gateState(state).allowed, true);
  state = recordVerdict(state, 'fail', 1);
  assert.equal(state.retriesUsed, 2);
  assert.equal(state.escalated, true);
  assert.equal(gateState(state).allowed, false);
  const passed = recordVerdict(state, 'pass', 0);
  assert.equal(passed.retriesUsed, 0);
  assert.equal(passed.escalated, false);

  const dir = mkdtempSync(join(tmpdir(), 'harness-review-'));
  const fixture = join(dir, 'fail.json');
  writeFileSync(
    fixture,
    JSON.stringify({
      verdict: 'fail',
      findings: [
        {
          ruleId: 'R5',
          severity: 'error',
          route: '/book',
          viewport: 375,
          issue: 'Fixture finding that must not repeat after the cap.',
          fixHint: 'Show the empty state.',
        },
      ],
    }),
  );
  const env = { HARNESS_REPORT_DIR: dir };
  const first = run(['review', '--fixture', fixture], env);
  assert.equal(first.status, 1, first.output);
  const second = run(['review', '--fixture', fixture], env);
  assert.equal(second.status, 2, second.output);
  assert.match(second.output, /maxRetries: 2/);
  const third = run(['review', '--fixture', fixture], env);
  assert.equal(third.status, 2, third.output);
  const review = JSON.parse(readFileSync(join(dir, 'review.json'), 'utf8'));
  assert.equal(review.findings[0].ruleId, 'review-retry-cap');
  assert.equal(review.escalated, true);
  assert.doesNotMatch(review.findings[0].issue, /Fixture finding/);
  const stored = JSON.parse(readFileSync(join(dir, 'review-state.json'), 'utf8'));
  assert.equal(stored.retriesUsed, 2);
  assert.equal(stored.maxRetries, 2);
  assert.equal(stored.escalated, true);
});

test('learn --dry-run proposes a sourced change without editing the pack', () => {
  const before = packStatus();
  const source = 'https://github.com/bestofyasi/y-design-harness/pull/1';
  const result = run([
    'learn',
    '--dry-run',
    '--kind',
    'rule',
    '--id',
    'R-LEARN-TEST',
    '--title',
    'Keep the total beside the action',
    '--rule',
    'You must show the full total beside the single primary action.',
    '--why',
    'People abandon the form when the price appears later.',
    '--break-when',
    'A custom quote says the price is confirmed within 24 hours.',
    '--source-pr',
    source,
  ]);
  assert.equal(result.status, 0, result.output);
  const proposal = readFileSync(resolve(root, 'harness-report/learning-proposal.md'), 'utf8');
  assert.match(proposal, new RegExp(`Source: ${source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  assert.match(proposal, /R-LEARN-TEST/);
  assert.match(proposal, /Keep the total beside the action/);
  assert.match(proposal, /does not change the pack/);
  assert.match(proposal, /```diff/);
  assert.equal(packStatus(), before);
  assert.equal(readFileSync(resolve(root, 'packs/sample/rules.md'), 'utf8').includes('R-LEARN-TEST'), false);
});
