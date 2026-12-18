# Agent instructions

`y-design-harness` is a reusable design harness. `engine/` is shareable and must stay free of brand, organization, and product copy. The active pack (`harness.config.json`, default `./packs/sample`) holds tokens, rules, UX, and templates.

## Completion gate

A task is not complete until `npm run harness:check` passes.

Gate 1 runs static rules, `tsc --noEmit`, and headless browser checks (one primary action, axe-core, horizontal overflow, 44px tap targets, and screenshots). Fix each reported rule id, file, line, message, and `fixHint`, then run the command again.

## Gate 2 review

After Gate 1 passes, run a fresh-context review:

```bash
npm run harness:review -- --dry-run
npm run harness:review
```

`--dry-run` writes `harness-report/review-bundle.json` and `review-prompt.md`. The payload is only `rules.md`, `ux.md`, `brief.md`, the git diff, and `harness-report/screenshots/`. It does not call a model or consume a retry.

A live review needs `HARNESS_REVIEW_API_KEY`, or `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`. Optional: `HARNESS_REVIEW_MODEL`, `HARNESS_REVIEW_BASE_URL`, `HARNESS_REVIEW_PROVIDER`. It writes `review.json` and `review.md`.

If the verdict is `fail`, fix the findings and review again. `harness-report/review-state.json` allows 2 failed reviews (`maxRetries: 2`). The next run stops and asks a human. Do not keep looping. Use `--reset` only after a person accepts another attempt.

## Human learning

Do not edit pack rules just to make a review pass. When a person approves a new rule, preview it:

```bash
npm run harness:learn -- --dry-run --kind rule --id R8 --title "..." --rule "..." --why "..." --break-when "..." --source-pr "#123"
```

That writes `harness-report/learning-proposal.md` and does not change the pack. A design owner can create `harness-learning/<slug>` and, with `--open-pr`, a draft PR. Never merge that PR yourself.

## Just-in-time docs

```bash
node engine/cli.mjs context list
node engine/cli.mjs context design
node engine/cli.mjs context rules
node engine/cli.mjs context ux
node engine/cli.mjs context brief
node engine/cli.mjs context tokens
node engine/cli.mjs context landing
node engine/cli.mjs context booking-flow
node engine/cli.mjs context patterns
node engine/cli.mjs context examples
```

`npm run harness:context -- <topic>` is the same command.

## While you build

- Import UI from `src/components/`. Do not invent primitives named in the pack `forbidden.json`.
- Style only with semantic classes compiled from the pack `tokens.json`. No raw hex, no arbitrary Tailwind values, no glass blur, no decorative gradients, no heavy shadows, no nested cards.
- Keep one `variant="primary"` action per screen. Primary actions meet the minimum tap size and are never `size="xs"`.
- Gate 1 lints unambiguous glossary terms. Words such as `room`, `order`, `admin`, `delete`, and `remove` are for Gate 2. Do not rename code identifiers to chase them.
- Ship default, loading, empty, error, and success when the template asks for them.
- Keep product changes in `src/` and the active pack. Do not hard-code a brand into `engine/`.
