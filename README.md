# y-design-harness

A reusable, community-shareable design harness for AI coding agents. The engine in `engine/` checks UI against a swappable pack. The sample pack, `packs/sample`, is a small daylight-studio booking app called Fieldhouse. Swap that pack for your own product without putting brand names into the engine.

A task is not complete until `npm run harness:check` passes.

## Quick start

```bash
git clone https://github.com/bestofyasi/y-design-harness.git
cd y-design-harness
npm install
npx playwright install chromium
npm run dev
```

The app serves `http://localhost:4173`.

| Route | What you should see |
|---|---|
| `/` | Landing page, one primary action: Check times & book |
| `/book` | Booking form with a live total |
| `/book?state=loading` | Skeletons and a disabled submit button |
| `/book?state=empty` | Empty state and one recovery action |
| `/book?state=error` | Preserved fields, inline errors, danger notice |
| `/book?state=success` | Confirmation `FH-2048` and a secondary action |

## Ask for docs just in time

Pack docs stay out of the agent prompt until a task needs them.

```bash
npm run harness:context -- list
npm run harness:context -- design
npm run harness:context -- rules
npm run harness:context -- ux
npm run harness:context -- brief
npm run harness:context -- tokens
npm run harness:context -- landing
npm run harness:context -- booking-flow
npm run harness:context -- patterns
npm run harness:context -- examples
```

`node engine/cli.mjs context <topic>` is the same command. `examples good` and `examples bad` print one side of the fixture pair.

## Run Gate 1

```bash
npm run harness:check
```

Gate 1 exits non-zero on any error. Each error prints a rule id, file, line, message, and `fixHint`.

A full run writes:

- `harness-report/report.md` and `harness-report/report.json`
- `harness-report/screenshots/<route>-<viewport>.png` for every preview route at 375, 768, and 1440

What it checks:

- `engine/banned.json` regex rules (raw hex, arbitrary Tailwind values, glass, gradients, heavy shadows, oversized radii) and the `Card Card` AST rule
- The active pack `forbidden.json`: components that are not exported, forbidden prop combinations, and Gate 1 glossary terms
- `tsc --noEmit`
- Playwright against `pack.json` `preview`: one primary action, axe-core (WCAG 2.1 A/AA), no horizontal overflow, 44px tap targets, and screenshots

`npm test` proves the checker fails those rules on purpose, including `packs/sample/examples/bad/BookingForm.tsx`. Ambiguous glossary words (`room`, `order`, `admin`, `delete`, `remove`) are Gate 2 and must not fail Gate 1.

## Gate 2 review

Inspect the zero-history packet without an API key:

```bash
npm run harness:review -- --dry-run
```

That writes `harness-report/review-bundle.json` and `harness-report/review-prompt.md`. The packet contains only the active pack's `rules.md`, `ux.md`, `brief.md`, the git diff, and the screenshots in `harness-report/screenshots/`.

Run it against a model after Gate 1 has rendered those screenshots:

```bash
export HARNESS_REVIEW_API_KEY="..."          # or OPENAI_API_KEY / ANTHROPIC_API_KEY
export HARNESS_REVIEW_MODEL="gpt-4o"         # optional
export HARNESS_REVIEW_BASE_URL="https://..." # optional OpenAI-compatible gateway
npm run harness:review
```

Set `HARNESS_REVIEW_PROVIDER=anthropic` when the key should call Anthropic. The command writes `harness-report/review.json` and `review.md` with `verdict` of `pass` or `fail` and findings (`ruleId`, `severity`, `route`, `viewport`, `issue`, `fixHint`).

Two failed reviews are the limit (`maxRetries: 2` in `harness-report/review-state.json`). The next run does not call the model. It tells you to escalate to a human. `npm run harness:review -- --reset` clears that counter only after a person wants another attempt.

## Learning proposals

`harness:learn` turns one approved finding into a pack proposal. It never merges to `main`.

```bash
npm run harness:learn -- --dry-run \
  --kind rule \
  --id R8 \
  --title "Keep the total beside the action" \
  --rule "You must show the full total beside the single primary action." \
  --why "People abandon the form when the price appears later." \
  --break-when "A custom quote says the price is confirmed within 24 hours." \
  --source-pr "#123"
```

`--kind` is `rule`, `ux`, `forbidden`, or `example`. `--dry-run` writes `harness-report/learning-proposal.md` and leaves the pack untouched. The proposal includes a `Source:` line for the PR you pass.

Omit `--dry-run` only when the working tree is clean. The command then creates `harness-learning/<slug>`, writes the pack edit, and adds a log under `packs/<name>/learnings/`. Add `--open-pr` to push that branch and open a draft PR with `gh pr create --draft`. A design owner merges it. The harness does not.

## Swap in a private pack

1. Copy `packs/sample` to `packs/<your-product>`.
2. Replace `tokens.json`, `rules.md`, `ux.md`, `brief.md`, `forbidden.json`, `DESIGN.md`, templates, and examples with your own. Keep Gate 1 glossary terms unambiguous. Leave code-shaped words (`order`, `remove`, `delete`) for human review.
3. Point `harness.config.json` at the new directory:

```json
{
  "pack": "./packs/<your-product>",
  "scan": ["src", "index.html"]
}
```

4. Rebuild `src/` against `npm run harness:context -- design`. Tailwind reads the active `tokens.json` through `engine/theme.mjs`, so `bg-surface`, `text-ink`, `font-display`, and `min-h-tap` follow that file.
5. Run `npm run harness:check`.

`engine/` should still contain no product name, palette, or organization. If a rule is true for every pack, put it in `engine/banned.json`. If it is true for one product, put it in the pack.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server on port 4173 |
| `npm run build` | `tsc --noEmit` and a production bundle |
| `npm test` | Checker fixtures, including known failures |
| `npm run harness:context -- <topic>` | Print one pack doc |
| `npm run harness:check` | Gate 1 |
| `npm run harness:review -- --dry-run` | Assemble the Gate 2 bundle without a model |
| `npm run harness:review` | Gate 2 live review, max 2 failed retries |
| `npm run harness:learn -- --dry-run ...` | Preview a pack proposal with its source PR |

## Continuous integration

`.github/workflows/harness.yml` installs dependencies, fetches `main`, and on pull requests runs `npm test`, `npm run build`, `npm run harness:check`, and `npm run harness:review -- --dry-run`. It uploads `harness-report/` (screenshots, the review bundle, and the prompt) as an artifact and posts the Gate 1 summary table on the PR.

`.github/CODEOWNERS` gives `/packs/` to `@bestofyasi`. On a fork, change that login to your design owner.

The browser step needs Chromium: `npx playwright install chromium`.

## Layout

```
engine/                 shareable checker, CLI, and token-to-Tailwind theme
packs/sample/           swappable Fieldhouse sample pack
src/                    sample React app
harness.config.json     which pack is active, and which files Gate 1 scans
harness-report/         generated by harness:check (gitignored)
```
