import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { loadActiveTokens, toTailwindTheme } from '../engine/theme.mjs';

const root = resolve(import.meta.dirname, '..');

function run(args) {
  const result = spawnSync(process.execPath, ['engine/cli.mjs', ...args], {
    cwd: root,
    encoding: 'utf8',
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ''}\n${result.stderr ?? ''}`,
  };
}

test('static check passes on the sample app', () => {
  const result = run(['check', '--static-only']);
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /Static checks passed/);
});

test('raw hex and arbitrary Tailwind values fail with fix hints', () => {
  const result = run(['check', '--static-only', '--scan', 'test/fixtures/raw-hex']);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /\[error\] no-raw-hex /);
  assert.match(result.output, /Replace arbitrary hex values with semantic Tailwind theme tokens/);
  assert.match(result.output, /\[error\] no-arbitrary-tailwind-values /);
  assert.match(result.output, /Use scale tokens generated from tokens\.json/);
});

test('forbidden components and prop combos fail with fix hints', () => {
  const badExample = run(['check', '--static-only', '--scan', 'packs/sample/examples/bad/BookingForm.tsx']);
  assert.equal(badExample.status, 1, badExample.output);
  assert.match(badExample.output, /packs\/sample\/examples\/bad\/BookingForm\.tsx:\d+/);
  assert.match(badExample.output, /\[error\] forbidden-component:GlassCard /);
  assert.match(badExample.output, /Use Panel from src\/components\/Panel/);
  assert.match(badExample.output, /\[error\] forbidden-component:Box /);
  assert.match(badExample.output, /Use semantic HTML/);
  assert.match(badExample.output, /\[error\] no-raw-hex /);
  assert.match(badExample.output, /\[error\] no-glassmorphism /);
  assert.match(badExample.output, /\[error\] no-decorative-gradients /);
  assert.match(badExample.output, /\[error\] no-heavy-shadows /);
  assert.match(badExample.output, /\[error\] no-huge-card-radius /);

  const combos = run(['check', '--static-only', '--scan', 'test/fixtures/prop-combo']);
  assert.equal(combos.status, 1, combos.output);
  assert.match(combos.output, /Use size='md' or size='lg' for primary actions\./);
  assert.match(combos.output, /Remove tone='positive' on destructive buttons\./);
  assert.match(combos.output, /Remove hideLabel and pass a visible label string\./);
  assert.equal(combos.output.includes('glossary:'), false, combos.output);
});

test('Gate 1 glossary terms fail and Gate 2 terms do not', () => {
  const glossary = run(['check', '--static-only', '--scan', 'test/fixtures/glossary']);
  assert.equal(glossary.status, 1, glossary.output);
  for (const term of ['venue', 'facility', 'reservation', 'ticket', 'vendor', 'luxury']) {
    assert.match(glossary.output, new RegExp(`\\[error\\] glossary:${term} `));
  }
  assert.match(glossary.output, /Use 'studio' instead of 'venue'/);
  assert.match(glossary.output, /Drop the word 'luxury'/);

  const gate2 = run(['check', '--static-only', '--scan', 'test/fixtures/gate2-terms']);
  assert.equal(gate2.status, 0, gate2.output);
});

test('nested Card elements fail the ast rule', () => {
  const result = run(['check', '--static-only', '--scan', 'test/fixtures/nested-card']);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /\[error\] no-nested-cards /);
  assert.match(result.output, /Flatten the hierarchy/);
});

test('context, review, and learn commands', () => {
  const list = run(['context', 'list']);
  assert.equal(list.status, 0, list.output);
  assert.match(list.output, /fieldhouse-sample/);
  assert.match(list.output, /\brules\b/);
  assert.match(list.output, /booking-flow/);

  const rules = run(['context', 'rules']);
  assert.equal(rules.status, 0, rules.output);
  assert.match(rules.output, /R1/);

  const flow = run(['context', 'booking-flow']);
  assert.equal(flow.status, 0, flow.output);
  assert.match(flow.output, /Request booking/);

  const ux = run(['context', 'ux']);
  assert.match(ux.output, /Sample default \(replace with `High`/);
  assert.match(ux.output, /\*\*Check:\*\* `human`/);
  assert.match(ux.output, /Gate 2 \(review\)/);

  const review = run(['review', '--help']);
  assert.equal(review.status, 0, review.output);
  assert.match(review.output, /--dry-run/);
  assert.match(review.output, /maxRetries: 2/);

  const learn = run(['learn', '--help']);
  assert.equal(learn.status, 0, learn.output);
  assert.match(learn.output, /--dry-run/);
  assert.match(learn.output, /--source-pr/);
  assert.match(learn.output, /npm run harness:check/);
});

test('Tailwind theme is compiled from the active pack tokens', () => {
  const { tokens } = loadActiveTokens(root);
  const theme = toTailwindTheme(tokens);
  assert.equal(theme.colors.accent, tokens.color.accent);
  assert.equal(theme.colors['surface-muted'], tokens.color.surfaceMuted);
  assert.equal(theme.borderRadius.md, tokens.radius.md);
  assert.equal(theme.extend.spacing.tap, `${tokens.constraints.minTapTargetPx}px`);
  assert.ok(theme.fontFamily.display.includes('Fraunces'));
  assert.equal(theme.fontSize.h1[0], tokens.typography.scale.h1.size);
});

test('locked glossary matches ux.md Gate 1 terms only', () => {
  const forbidden = JSON.parse(readFileSync(resolve(root, 'packs/sample/forbidden.json'), 'utf8'));
  const terms = forbidden.glossaryLint.map((entry) => entry.bannedTerm);
  assert.deepEqual(terms, ['\\bvenue\\b', '\\bfacility\\b', '\\breservation\\b', '\\bticket\\b', '\\bvendor\\b', '\\bluxury\\b']);
  const ux = readFileSync(resolve(root, 'packs/sample/ux.md'), 'utf8');
  assert.match(ux, /\| `studio` \| `room` \| Gate 2/);
  assert.match(ux, /\| `booking` \| `order` \| Gate 2/);
  assert.match(ux, /\| `cancel booking` \| `delete`, `void`, `remove` \| Gate 2/);
});
