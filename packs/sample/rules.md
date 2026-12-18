# Fieldhouse Design Rules

Every rule uses `must`, `must-not`, or `should`. No soft wording.
Every rule carries its `Why`, `Break when`, `Check` (`auto` for Gate 1, `human` for Gate 2 / PR review), `Source`, and a short Bad vs Good example.

---

## R1. Accent colour on primary action only
- **Rule:** You **must-not** use `color.accent` (`bg-accent`) on decorative badges, borders, headings, or secondary buttons; it **must** appear only on the single primary action per screen.
- **Why:** Guests scanning on mobile should spot the one next step immediately without competing visual noise.
- **Break when:** Never on guest-facing screens. Allowed in internal host tools when highlighting an active filter tab.
- **Check:** `auto`
- **Source:** Initial sample pack (PR #1, @design-owner)

```tsx
// Bad
<span className="bg-accent text-accent-ink px-2 py-1">Popular</span>
<Button variant="primary">See photos</Button>
<Button variant="primary">Request booking</Button>

// Good
<span className="bg-surface-muted text-ink-muted px-2 py-1 text-small">North light</span>
<Button variant="secondary">See photos</Button>
<Button variant="primary">Request booking</Button>
```

---

## R2. Two font families maximum
- **Rule:** Screens **must-not** load or reference more than two font families (`Fraunces` for display/headings, `Inter` for body and controls).
- **Why:** Mixing extra fonts makes small booking pages feel stitched together and slows mobile first paint.
- **Break when:** Never. Monospace is allowed only for booking reference codes via `font-mono`.
- **Check:** `auto`
- **Source:** Initial sample pack (PR #1, @design-owner)

```tsx
// Bad
<h1 style={{ fontFamily: "'Playfair Display', serif" }}>Studio A</h1>
<p style={{ fontFamily: "'Poppins', sans-serif" }}>Daylight studio</p>

// Good
<h1 className="font-display text-h1 text-ink">Studio A</h1>
<p className="font-body text-body text-ink-muted">Daylight studio</p>
```

---

## R3. Import real components instead of rebuilding primitives
- **Rule:** You **must** import shared UI elements (`Button`, `Field`, `Panel`, `Notice`, `EmptyState`) from `src/components/` and **must-not** rebuild them with raw `<button>` or nested styled `<div>` wrappers.
- **Why:** Rebuilt controls drift on focus rings, 44px tap targets, and keyboard handling.
- **Break when:** Only when creating a brand-new component in `src/components/` itself, approved in a PR.
- **Check:** `auto`
- **Source:** Initial sample pack (PR #1, @design-owner)

```tsx
// Bad
<button className="px-4 py-2 rounded-2xl bg-[#A63E1F] text-white shadow-xl">
  Request booking
</button>

// Good
import { Button } from '@/components/Button';
<Button variant="primary">Request booking</Button>
```

---

## R4. Flat hierarchy without nested cards
- **Rule:** You **must-not** nest a `Panel` inside another `Panel` or add heavy shadows (`shadow-xl`, `shadow-2xl`) and glass blur (`backdrop-blur`).
- **Why:** Stacked boxes eat horizontal space on 375px phones and create the generic AI dashboard look.
- **Break when:** Never. Use spacing (`gap-6`), a 1px divider (`border-border`), or `bg-surface-muted` bands for grouping.
- **Check:** `auto`
- **Source:** Initial sample pack (PR #1, @design-owner)

```tsx
// Bad
<Panel className="shadow-xl rounded-3xl">
  <Panel className="backdrop-blur-md">Price breakdown</Panel>
</Panel>

// Good
<Panel>
  <SummaryList items={priceRows} />
</Panel>
```

---

## R5. Every screen ships with all core states
- **Rule:** Every data-driven or form screen **must** implement `default`, `loading`, `empty`, `error`, and `success` states, plus remain usable at `375px` width and `200%` text size.
- **Why:** Agents routinely build only the happy path, leaving blank screens or broken layouts when availability is empty or a network call fails.
- **Break when:** Static informational pages with no async data or form submission.
- **Check:** `human`
- **Source:** Initial sample pack (PR #1, @design-owner)

```tsx
// Bad
if (!slots) return null;

// Good
if (status === 'loading') return <Skeleton rows={3} />;
if (status === 'error') return <EmptyState title="Could not load times" actionLabel="Try again" onAction={retry} />;
if (slots.length === 0) return <EmptyState title="No open times on this date" actionLabel="Pick another date" onAction={resetDate} />;
```

---

## R6. Never rely on colour alone for status
- **Rule:** Validation errors, availability states, and confirmation notices **must** pair colour with an explicit text label or icon.
- **Why:** Colour-only indicators fail colour-blind users and wash out on phones in bright daylight.
- **Break when:** Never.
- **Check:** `human`
- **Source:** Initial sample pack (PR #1, @design-owner)

```tsx
// Bad
<input className="border-danger" />

// Good
<Field label="Email" error="Enter an email address so we can send your booking confirmation." />
```

---

## R7. Show total price before the primary action
- **Rule:** The booking screen **should** display the full estimated total (base rate plus any fees) directly above or beside the `Request booking` button before submission.
- **Why:** Surprises at the final step are the top cause of booking form abandonment.
- **Break when:** Custom multi-day shoots that require manual quoting, where the slot must explicitly read "Custom quote, confirmed within 24 hours".
- **Check:** `human`
- **Source:** Initial sample pack (PR #1, @design-owner)

```tsx
// Bad
<Button variant="primary">Request booking</Button>

// Good
<SummaryList items={[{ label: 'Total (4 hours)', value: '$240' }]} />
<Button variant="primary">Request booking</Button>
```
