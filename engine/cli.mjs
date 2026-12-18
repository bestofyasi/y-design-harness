#!/usr/bin/env node
import { renderContext } from './context.mjs';

const HELP = `y-design-harness

Usage:
  node engine/cli.mjs context [list|<topic>]
  node engine/cli.mjs check [options]
  node engine/cli.mjs review [--help]
  node engine/cli.mjs learn [--help]

A task is not complete until \`npm run harness:check\` passes.

context    Load just the pack doc you need (design, rules, ux, brief, tokens, templates, patterns, examples).
check      Gate 1: static rules, TypeScript, and headless browser checks.
review     Milestone 3 stub. Human review of screenshots and pack rules.
learn      Milestone 3 stub. Turn accepted review notes into candidate rules.

The engine reads harness.config.json and stays free of brand copy.
Product rules, tokens, and UX live in the pack that config points at.
`;

const CHECK_HELP = `Usage: node engine/cli.mjs check [options]

Run Gate 1. Exits 0 when every check passes, 1 when any error is found.
Every error prints a rule id, file, line, message, and fixHint.

Options:
  --scan <path>     Scan this file or directory instead of harness.config.json "scan". Repeatable.
  --static-only     Static rules only. Skips tsc and the browser.
  --skip-typecheck  Skip tsc --noEmit.
  --skip-runtime    Skip the Playwright preview checks.
  --help            Show this help.

Full check writes harness-report/report.json, harness-report/report.md,
and screenshots under harness-report/screenshots/.
`;

const REVIEW_HELP = `Usage: node engine/cli.mjs review [options]

Gate 2 review stub.

Options:
  --help    Show this help.

Milestone 3 will build a review packet from harness-report screenshots,
pack rules marked for a human, and glossary terms that are too ambiguous
to lint automatically. This command does not score screens or edit rules.

A task is not complete until \`npm run harness:check\` passes.
`;

const LEARN_HELP = `Usage: node engine/cli.mjs learn [options]

Rule-learning stub.

Options:
  --help    Show this help.

Milestone 3 will turn accepted review notes into candidate pack rules for
a person to edit and merge. This command does not change rules, tokens, or code.

A task is not complete until \`npm run harness:check\` passes.
`;

async function main() {
  const { command, positionals, options } = parseArgs(process.argv.slice(2));
  if (!command || command === 'help' || (options.help && command === 'help')) {
    console.log(HELP.trim());
    return 0;
  }
  if (command === 'context') {
    if (options.help) {
      console.log(HELP.trim());
      return 0;
    }
    const [topic, subtopic] = positionals;
    const result = renderContext(process.cwd(), topic, subtopic);
    console.log(result.text);
    return result.code;
  }
  if (command === 'check') {
    if (options.help) {
      console.log(CHECK_HELP.trim());
      return 0;
    }
    const { runCheck } = await import('./checks/run.mjs');
    return runCheck({ start: process.cwd(), options });
  }
  if (command === 'review') {
    console.log(REVIEW_HELP.trim());
    return 0;
  }
  if (command === 'learn') {
    console.log(LEARN_HELP.trim());
    return 0;
  }
  console.error(`Unknown command "${command}".\n\n${HELP.trim()}`);
  return 2;
}

function parseArgs(argv) {
  if (argv.length === 0 || argv[0] === '--help' || argv[0] === '-h') {
    return { command: 'help', positionals: [], options: emptyOptions() };
  }
  const command = argv[0];
  const positionals = [];
  const options = emptyOptions();
  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--static-only') options.staticOnly = true;
    else if (arg === '--skip-runtime') options.skipRuntime = true;
    else if (arg === '--skip-typecheck') options.skipTypecheck = true;
    else if (arg === '--scan') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error('--scan requires a path.');
      options.scan.push(value);
      index += 1;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option "${arg}". Run "node engine/cli.mjs ${command} --help".`);
    } else positionals.push(arg);
  }
  return { command, positionals, options };
}

function emptyOptions() {
  return { help: false, scan: [], staticOnly: false, skipRuntime: false, skipTypecheck: false };
}

main()
  .then((code) => {
    process.exitCode = code ?? 0;
  })
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 2;
  });
