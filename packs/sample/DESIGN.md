# Fieldhouse Design Index

Thin component and assembly index for the Fieldhouse sample pack.
Do not copy component internals here. Always import real components from `src/components/`.

## Sources of truth
- Tokens: `packs/sample/tokens.json` (compiled into Tailwind theme; no raw hex or arbitrary values)
- Design rules: `packs/sample/rules.md`
- UX & research constraints: `packs/sample/ux.md`
- Active task brief: `packs/sample/brief.md`
- Flow templates (load on demand): `packs/sample/templates/landing.md`, `packs/sample/templates/booking-flow.md`
- State checklist: `packs/sample/patterns/states.md`

## Component index (which component for which job)
| Job | Component | Source path | Notes |
|---|---|---|---|
| Page frame & max width | `PageShell` | `src/components/PageShell.tsx` | Handles header, main landmark, footer |
| Primary / secondary action | `Button` | `src/components/Button.tsx` | Variants: `primary`, `secondary`, `ghost`, `danger`; min 44px height |
| Grouped content surface | `Panel` | `src/components/Panel.tsx` | Solid `bg-surface` + 1px `border-border`; never nest `Panel` inside `Panel` |
| Text / date / select input | `Field` | `src/components/Field.tsx` | Always renders visible `<label>`, helper text, and inline error |
| Inline status & feedback | `Notice` | `src/components/Notice.tsx` | Tones: `info`, `success`, `warning`, `danger`; includes icon + text |
| Loading placeholder | `Skeleton` | `src/components/Skeleton.tsx` | Matches final block height to prevent layout shift |
| Empty or error fallback | `EmptyState` | `src/components/EmptyState.tsx` | Plain heading, 1-line reason, 1 recovery action |
| Price & summary row | `SummaryList` | `src/components/SummaryList.tsx` | Key-value rows for date, hours, and total price |

## Screen assembly patterns
- **Landing page:** `PageShell` -> editorial hero (1 photo, 1 display headline, 1 `Button variant="primary"`) -> studio facts `SummaryList` -> studio list -> quiet footer.
- **Booking form:** `PageShell` -> 2-column desktop / single-column mobile (`Field` inputs on left, sticky `Panel` with `SummaryList` + total price on right, 1 `Button variant="primary"`).
- **Confirmation:** `PageShell` -> `Notice tone="success"` + booking reference + `SummaryList` + `Button variant="secondary"` to adjust or cancel.

## Hard limits (summary)
- Maximum 2 font families: `Fraunces` (headings) and `Inter` (UI/body).
- `color.accent` is reserved strictly for the single primary `Button` on screen.
- Every interactive screen must implement all states in `packs/sample/patterns/states.md`.
