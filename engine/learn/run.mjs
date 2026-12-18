import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadPack } from '../load-pack.mjs';
import { reportDir } from '../reviewer/bundle.mjs';
import { buildProposal, slugify } from './proposal.mjs';

const HELP = `Usage: node engine/cli.mjs learn [options]

Turn one human-approved finding into a pack proposal. This command never
merges to main and never edits the pack during --dry-run.

Options:
  --kind <rule|ux|forbidden|example>   What to propose.
  --id <id>                            Rule or note id. Inferred when omitted.
  --title <text>                       Short title. Preferred glossary term for forbidden.
  --rule <text>                        The rule text, or the banned glossary term.
  --why <text>                         Why the rule exists.
  --break-when <text>                  When the rule may be broken.
  --source-pr <ref>                    PR, URL, or number a human can trace. Required.
  --component <name>                   With --kind forbidden, forbid a component name.
  --dry-run                            Write harness-report/learning-proposal.md only.
  --open-pr                            After creating harness-learning/<slug>, push and open a draft PR.
  --help                               Show this help.

Without --dry-run, the command creates branch harness-learning/<slug>, writes
the pack edit, and adds packs/<name>/learnings/<slug>.md. The working tree
must be clean. --open-pr runs \`gh pr create --draft\` and still does not merge.

A task is not complete until \`npm run harness:check\` passes.
`;

export function runLearn({ start, argv }) {
  const options = parseLearnArgs(argv);
  if (options.help || argv.length === 0) {
    console.log(HELP.trim());
    return argv.length === 0 ? 2 : 0;
  }
  const loaded = loadPack(start);
  const proposal = buildProposal(loaded, options);
  const dir = reportDir(start);
  mkdirSync(dir, { recursive: true });
  const previewPath = resolve(dir, 'learning-proposal.md');
  writeFileSync(previewPath, proposal.markdown);

  if (options.dryRun) {
    console.log(`Wrote ${previewPath.startsWith(start) ? previewPath.slice(start.length + 1) : previewPath}`);
    console.log(`Source: ${proposal.source}`);
    console.log('Dry run only. Pack files were not changed and nothing was merged.');
    return 0;
  }

  ensureClean(start);
  const branch = `harness-learning/${proposal.slug || slugify(proposal.id)}`;
  ensureBranchAvailable(start, branch);
  git(start, ['checkout', '-b', branch]);
  writeFileSync(resolve(start, proposal.edit.path), proposal.edit.after);
  const logPath = learningsPath(loaded, proposal.slug);
  mkdirSync(dirname(resolve(start, logPath)), { recursive: true });
  writeFileSync(resolve(start, logPath), proposal.log);
  git(start, ['add', '--', proposal.edit.path, logPath]);
  git(start, ['commit', '-m', `Propose pack learning: ${proposal.slug}`]);
  console.log(`Created ${branch}`);
  console.log(`Source: ${proposal.source}`);
  console.log('The pack change is committed on that branch only. It is not merged.');

  if (options.openPr) {
    git(start, ['push', '-u', 'origin', 'HEAD']);
    const body = `${proposal.markdown}\n\nThis draft does not merge itself. The design owner reviews it.`;
    const created = spawnSync(
      'gh',
      ['pr', 'create', '--draft', '--title', `Learning proposal: ${proposal.id} ${options.title}`, '--body', body],
      { cwd: start, encoding: 'utf8' },
    );
    if (created.status !== 0) {
      throw new Error(created.stderr || created.stdout || 'gh pr create --draft failed. The branch was not merged.');
    }
    console.log(created.stdout.trim());
  }
  return 0;
}

function learningsPath(loaded, slug) {
  const packRel = loaded.config.pack.replace(/^\.\//, '').replace(/\/$/, '');
  return `${packRel}/learnings/${slug}.md`;
}

function ensureClean(root) {
  const status = git(root, ['status', '--porcelain'], true);
  if (status.stdout.trim()) {
    throw new Error('Working tree is not clean. Commit or stash first, or pass --dry-run to preview without writing the pack.');
  }
}

function ensureBranchAvailable(root, branch) {
  const existing = git(root, ['rev-parse', '--verify', '--quiet', branch], true);
  if (existing.status === 0) {
    throw new Error(`Branch ${branch} already exists. Pick a new --id or delete that branch. Nothing was merged.`);
  }
}

function git(root, args, allowFailure = false) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (!allowFailure && result.status !== 0) {
    throw new Error((result.stderr || result.stdout || `git ${args.join(' ')} failed`).trim());
  }
  return result;
}

function parseLearnArgs(argv) {
  const options = {
    help: false,
    dryRun: false,
    openPr: false,
    kind: '',
    id: '',
    title: '',
    rule: '',
    why: '',
    breakWhen: '',
    sourcePr: '',
    component: '',
  };
  const values = {
    '--kind': 'kind',
    '--id': 'id',
    '--title': 'title',
    '--rule': 'rule',
    '--why': 'why',
    '--break-when': 'breakWhen',
    '--source-pr': 'sourcePr',
    '--component': 'component',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--open-pr') options.openPr = true;
    else if (values[arg]) {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value.`);
      options[values[arg]] = value;
      index += 1;
    } else {
      throw new Error(`Unknown option "${arg}". Run "node engine/cli.mjs learn --help".`);
    }
  }
  return options;
}
