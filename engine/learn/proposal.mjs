import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { readFileSync } from 'node:fs';

export function buildProposal(loaded, input) {
  const kind = input.kind;
  if (!['rule', 'ux', 'forbidden', 'example'].includes(kind)) {
    throw new Error('--kind must be rule, ux, forbidden, or example.');
  }
  if (!input.title || !input.rule || !input.sourcePr) {
    throw new Error('learn requires --title, --rule, and --source-pr. Nothing is written to the pack without them.');
  }
  const id = input.id || defaultId(loaded, kind, input.title);
  const source = input.sourcePr;
  const target = targetFor(loaded, kind, id, input);
  const before = exists(target.abs) ? readFileSync(target.abs, 'utf8') : '';
  const after = nextContents(kind, before, { ...input, id, source });
  if (before === after) {
    throw new Error(`The proposal does not change ${target.path}.`);
  }
  const edit = { path: target.path, before, after };
  const log = logEntry({ ...input, id, source, target: target.path });
  const markdown = renderMarkdown({ ...input, id, source, kind, edit, log });
  return { id, kind, source, slug: slugify(id || input.title), edit, log, markdown };
}

function targetFor(loaded, kind, id, input) {
  const packRel = toRepoPath(loaded.root, loaded.packDir);
  if (kind === 'rule') return file(loaded, packRel, loaded.pack.paths?.rules ?? 'rules.md');
  if (kind === 'ux') return file(loaded, packRel, loaded.pack.paths?.ux ?? 'ux.md');
  if (kind === 'forbidden') return file(loaded, packRel, loaded.pack.paths?.forbidden ?? 'forbidden.json');
  const name = `${slugify(input.id || input.title) || 'example'}.md`;
  const examples = loaded.pack.paths?.examples ?? 'examples';
  return file(loaded, packRel, `${examples}/good/${name}`);
}

function file(loaded, packRel, relPath) {
  const normalized = relPath.replace(/^\.\//, '');
  const abs = resolve(loaded.packDir, normalized);
  return { abs, path: `${packRel}/${normalized}`.replace(/\/+/g, '/') };
}

function nextContents(kind, before, input) {
  if (kind === 'rule') return appendRule(before, input);
  if (kind === 'ux') return appendUx(before, input);
  if (kind === 'forbidden') return appendForbidden(before, input);
  return exampleDoc(input);
}

function appendRule(before, input) {
  const heading = `## ${input.id}. ${input.title}`;
  if (before.includes(heading)) {
    throw new Error(`${input.id} already exists in rules.md. Choose a new --id.`);
  }
  const section = [
    heading,
    `- **Rule:** ${input.rule}`,
    `- **Why:** ${input.why || 'Add the reason before merging this proposal.'}`,
    `- **Break when:** ${input.breakWhen || 'Never, unless a later reviewed proposal says otherwise.'}`,
    '- **Check:** `human`',
    `- **Source:** ${input.source}`,
    '',
  ].join('\n');
  return `${before.trimEnd()}\n\n---\n\n${section}`;
}

function appendUx(before, input) {
  const block = [
    `- **${input.id}:** ${input.rule}`,
    `  - **Source:** ${input.source}`,
    '  - **Confidence:** Assumption (validate in first user test; replace with `High` / `Medium` / `Low`)',
    '  - **Check:** `human`',
    `  - **Why:** ${input.why || input.title}`,
    '',
  ].join('\n');
  if (before.includes(`**${input.id}:**`)) {
    throw new Error(`${input.id} already exists in ux.md. Choose a new --id.`);
  }
  const heading = '## Learned constraints';
  if (before.includes(heading)) return `${before.trimEnd()}\n\n${block}`;
  return `${before.trimEnd()}\n\n${heading}\n${block}`;
}

function appendForbidden(before, input) {
  const data = JSON.parse(before || '{}');
  data.glossaryLint = Array.isArray(data.glossaryLint) ? data.glossaryLint : [];
  data.notExportedComponents = Array.isArray(data.notExportedComponents) ? data.notExportedComponents : [];
  if (input.component) {
    if (data.notExportedComponents.some((entry) => entry.name === input.component)) {
      throw new Error(`Component ${input.component} is already forbidden.`);
    }
    data.notExportedComponents.push({
      name: input.component,
      fixHint: `${input.rule} (Source: ${input.source})`,
    });
  } else {
    const term = input.rule.trim();
    const pattern = term.startsWith('\\') ? term : `\\b${escapeRegex(term)}\\b`;
    if (data.glossaryLint.some((entry) => entry.bannedTerm === pattern)) {
      throw new Error(`Glossary term ${term} is already forbidden.`);
    }
    data.glossaryLint.push({
      bannedTerm: pattern,
      preferredTerm: input.title,
      caseInsensitive: true,
      fixHint: `${input.why || `Use '${input.title}' instead of '${term}'.`} (Source: ${input.source})`,
    });
  }
  return `${JSON.stringify(data, null, 2)}\n`;
}

function exampleDoc(input) {
  return [
    `# Good example: ${input.title}`,
    '',
    `Source: ${input.source}`,
    '',
    input.rule.trim(),
    '',
    input.why ? `Why: ${input.why}` : '',
    input.breakWhen ? `Break when: ${input.breakWhen}` : '',
    '',
  ]
    .filter((line) => line !== '')
    .join('\n')
    .concat('\n');
}

function logEntry(input) {
  return [
    `# ${input.id} ${input.title}`,
    '',
    `Source: ${input.source}`,
    `Kind: ${input.kind}`,
    `Target: ${input.target}`,
    '',
    'A person must review this proposal. The harness does not merge it.',
    '',
  ].join('\n');
}

function renderMarkdown(input) {
  const diff = unifiedDiff(input.edit.path, input.edit.before, input.edit.after);
  return [
    '# Learning proposal',
    '',
    'This preview does not change the pack and does not merge itself.',
    '',
    `- Kind: ${input.kind}`,
    `- Id: ${input.id}`,
    `- Title: ${input.title}`,
    `Source: ${input.source}`,
    `- Target: ${input.edit.path}`,
    '',
    '## Log entry',
    '',
    input.log.trimEnd(),
    '',
    '## Patch',
    '',
    '```diff',
    diff.trimEnd(),
    '```',
    '',
  ].join('\n');
}

function defaultId(loaded, kind, title) {
  if (kind === 'rule') {
    const text = readFileSync(resolve(loaded.packDir, loaded.pack.paths?.rules ?? 'rules.md'), 'utf8');
    const numbers = [...text.matchAll(/^## R(\d+)\./gm)].map((match) => Number(match[1]));
    const next = numbers.length ? Math.max(...numbers) + 1 : 1;
    return `R${next}`;
  }
  if (kind === 'ux') return `R-UX-${slugify(title) || 'learned'}`;
  if (kind === 'forbidden') return slugify(title) || 'forbidden-term';
  return slugify(title) || 'example';
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function unifiedDiff(pathLabel, before, after) {
  const dir = mkdtempSync(join(tmpdir(), 'harness-diff-'));
  const a = join(dir, 'before');
  const b = join(dir, 'after');
  writeFileSync(a, before);
  writeFileSync(b, after);
  const result = spawnSync('git', ['diff', '--no-index', '--no-color', '--', a, b], { encoding: 'utf8' });
  const text = result.stdout || result.stderr || '';
  return text.replaceAll(a, `a/${pathLabel}`).replaceAll(b, `b/${pathLabel}`);
}

function exists(file) {
  try {
    readFileSync(file);
    return true;
  } catch {
    return false;
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toRepoPath(root, file) {
  return relative(root, file).split(sep).join('/');
}
