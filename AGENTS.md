# Agent instructions

`y-design-harness` is a reusable design harness. `engine/` is shareable and must stay free of brand, organization, and product copy. The active pack (`harness.config.json`, default `./packs/sample`) holds tokens, rules, UX, and templates.

## Completion gate

A task is not complete until `npm run harness:check` passes.

That command is Gate 1. It runs static rules, `tsc --noEmit`, and headless browser checks (one primary action, axe-core, horizontal overflow, 44px tap targets, and screenshots). Read each reported rule id, file, line, message, and `fixHint`. Fix the cause and run the command again.

## Just-in-time docs

Do not load the whole pack up front. Ask the CLI for the slice you need:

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

- Import UI from `src/components/`. Do not invent primitives named in the pack `forbidden.json` (`Box`, `Flex`, `VStack`, `HStack`, `GlassCard`, and any later additions).
- Style only with semantic classes compiled from the pack `tokens.json` (`engine/theme.mjs` wires them into Tailwind). No raw hex, no arbitrary Tailwind values, no glass blur, no decorative gradients, no heavy shadows, no nested cards.
- Keep one `variant="primary"` action per screen. Primary actions use at least the pack minimum tap size and are never `size="xs"`.
- Use the pack glossary. Gate 1 terms are linted. Ambiguous words (`room`, `order`, `admin`, `delete`, `remove`) are for human review. Do not rename code identifiers to chase them.
- Ship the states a template asks for: default, loading, empty, error, and success.
- Keep product changes in `src/` and the active pack. Do not hard-code a brand into `engine/`.

## Other commands

- `npm run dev` starts the sample app.
- `npm test` proves Gate 1 fails, with a `fixHint`, on known-bad fixtures.
- `npm run harness:review` and `npm run harness:learn` are Milestone 3 stubs. They do not update rules.
