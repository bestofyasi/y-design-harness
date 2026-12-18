import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildBundle, renderPrompt, reportDir } from './bundle.mjs';
import { createFetchProvider, resolveProvider } from './model.mjs';
import { normalizeReview, parseReviewJson, validateReview } from './schema.mjs';
import { emptyState, gateState, loadState, recordVerdict, saveState } from './state.mjs';

const HELP = `Usage: node engine/cli.mjs review [options]

Fresh-context Gate 2 review. The payload contains only the active pack's
rules.md, ux.md, brief.md, the current git diff, and rendered screenshots.

Options:
  --dry-run     Write harness-report/review-bundle.json and review-prompt.md.
                Does not call a model and does not consume a retry.
  --reset       Clear harness-report/review-state.json before this run.
  --fixture <f> Read a model JSON file instead of calling the API (tests and offline runs).
  --help        Show this help.

Live reviews read HARNESS_REVIEW_API_KEY, or OPENAI_API_KEY / ANTHROPIC_API_KEY.
Optional: HARNESS_REVIEW_MODEL, HARNESS_REVIEW_BASE_URL, HARNESS_REVIEW_PROVIDER.

A fail verdict may be retried at most 2 times (maxRetries: 2). The next run
escalates to a human and does not call the model. A pass clears the counter.

A task is not complete until \`npm run harness:check\` passes.
`;

export async function runReview({ start, argv }) {
  const options = parseReviewArgs(argv);
  if (options.help) {
    console.log(HELP.trim());
    return 0;
  }

  const root = start;
  const dir = reportDir(root);
  mkdirSync(dir, { recursive: true });
  const bundle = buildBundle(root);
  const prompt = renderPrompt(bundle);
  writeFileSync(resolve(dir, 'review-bundle.json'), `${JSON.stringify(bundle, null, 2)}\n`);
  writeFileSync(resolve(dir, 'review-prompt.md'), prompt);

  if (options.dryRun) {
    console.log(`Wrote ${display(root, dir)}/review-bundle.json`);
    console.log(`Wrote ${display(root, dir)}/review-prompt.md`);
    console.log(`Screenshots: ${bundle.screenshots.length}`);
    console.log('Dry run only. No model call and no retry was consumed.');
    return 0;
  }

  const statePath = resolve(dir, 'review-state.json');
  let state = options.reset ? emptyState() : loadState(statePath);
  if (options.reset) saveState(statePath, state);

  const gate = gateState(state);
  if (!gate.allowed) {
    const review = escalationReview(state);
    writeReview(dir, review, state);
    console.log(gate.reason);
    console.log('fixHint: A person should read harness-report/review.md. Use --reset only after they accept another attempt.');
    return 2;
  }

  let review;
  try {
    review = await requestReview(bundle, prompt, root, options.fixture);
  } catch (error) {
    review = {
      verdict: 'fail',
      findings: [
        {
          ruleId: 'review-schema',
          severity: 'error',
          route: '*',
          viewport: 0,
          issue: error.message,
          fixHint: 'Re-run the review. The model must return the JSON object described in the prompt.',
        },
      ],
    };
  }

  state = recordVerdict(state, review.verdict, review.findings.length);
  saveState(statePath, state);
  writeReview(dir, review, state);
  printReview(review, state);
  if (state.escalated) {
    console.log('Retry cap reached (maxRetries: 2). Escalate to a human reviewer.');
  }
  if (review.verdict === 'pass') return 0;
  return state.escalated ? 2 : 1;
}

function acceptModelOutput(raw) {
  let parsed;
  try {
    parsed = parseReviewJson(raw);
  } catch (error) {
    throw new Error(error.message);
  }
  const validation = validateReview(parsed);
  if (!validation.ok) {
    throw new Error(validation.errors.join(' '));
  }
  return normalizeReview(parsed);
}

async function requestReview(bundle, prompt, root, fixture) {
  if (fixture) return acceptModelOutput(readFileSync(resolve(root, fixture), 'utf8'));
  const config = resolveProvider();
  if (!config.apiKey) {
    throw new Error('Set HARNESS_REVIEW_API_KEY or OPENAI_API_KEY / ANTHROPIC_API_KEY, or pass --dry-run.');
  }
  const provider = createFetchProvider(config);
  let last = 'The model did not return valid review JSON.';
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const suffix = attempt === 1 ? '' : `\n\nThe previous reply was invalid: ${last}\nReturn only the JSON object.`;
    const text = await provider.complete(`${prompt}${suffix}`, bundle.screenshots, root);
    try {
      return acceptModelOutput(text);
    } catch (error) {
      last = error.message;
    }
  }
  throw new Error(last);
}

function escalationReview(state) {
  return {
    verdict: 'fail',
    findings: [
      {
        ruleId: 'review-retry-cap',
        severity: 'error',
        route: '*',
        viewport: 0,
        issue: `Gate 2 failed ${state.retriesUsed} time(s), which meets maxRetries: ${state.maxRetries}.`,
        fixHint: 'Stop the agent fix loop. A person should review the findings, then run harness:review --reset if another attempt is wanted.',
      },
    ],
  };
}

function writeReview(dir, review, state) {
  const payload = { ...review, retriesUsed: state.retriesUsed, maxRetries: state.maxRetries, escalated: state.escalated };
  writeFileSync(resolve(dir, 'review.json'), `${JSON.stringify(payload, null, 2)}\n`);
  writeFileSync(resolve(dir, 'review.md'), renderMarkdown(payload));
}

function renderMarkdown(payload) {
  const lines = [
    '# Design harness · Gate 2',
    '',
    `**Verdict:** ${payload.verdict}`,
    `**Retries used:** ${payload.retriesUsed} / ${payload.maxRetries}`,
    `**Escalated:** ${payload.escalated ? 'yes' : 'no'}`,
    '',
    '| Rule | Severity | Route | Viewport | Issue | Fix |',
    '|---|---|---|---|---|---|',
  ];
  if (payload.findings.length === 0) {
    lines.push('| — | — | — | — | None | — |');
  } else {
    for (const finding of payload.findings) {
      lines.push(
        `| ${cell(finding.ruleId)} | ${cell(finding.severity)} | ${cell(finding.route)} | ${cell(finding.viewport)} | ${cell(finding.issue)} | ${cell(finding.fixHint)} |`,
      );
    }
  }
  lines.push('');
  return lines.join('\n');
}

function printReview(review, state) {
  console.log(`Gate 2 ${review.verdict}. Retries used: ${state.retriesUsed} / ${state.maxRetries}.`);
  for (const finding of review.findings) {
    console.log(`[${finding.severity}] ${finding.ruleId} ${finding.route}:${finding.viewport}`);
    console.log(finding.issue);
    console.log(`fixHint: ${finding.fixHint}`);
  }
}

function parseReviewArgs(argv) {
  const options = { help: false, dryRun: false, reset: false, fixture: '' };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--reset') options.reset = true;
    else if (arg === '--fixture') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error('--fixture requires a JSON file.');
      options.fixture = value;
      index += 1;
    } else {
      throw new Error(`Unknown option "${arg}". Run "node engine/cli.mjs review --help".`);
    }
  }
  return options;
}

function display(root, dir) {
  const rel = dir.startsWith(root) ? dir.slice(root.length + 1) : dir;
  return rel || 'harness-report';
}

function cell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}
