# Template: Studio Landing Page (`/`)

Load on demand via `harness context landing`.

## Section order
1. **Header (`PageShell`):** Wordmark (`Fieldhouse`) on the left, max 3 plain links (`Studios`, `Rates`, `FAQ`). No primary accent button in the header so the hero CTA stays unique.
2. **Hero:** Full-width daylight studio photo (`aspect-[16/9]` desktop, `aspect-[4/3]` mobile), concise `Fraunces` `h1`, 2-line factual summary (location, square metres, light direction), and the single `Button variant="primary"` (`Check times & book`).
3. **Key facts (`SummaryList` inside `Panel`):** Floor area, ceiling height, natural light hours, hourly rate, and what is included (stands, steamer, Wi-Fi).
4. **How booking works:** 3 numbered plain steps (Pick a time -> Request booking -> Host confirms within 2 hours). No decorative icon circles.
5. **Footer (`PageShell`):** Address, direct host email, cancellation policy link.

## Mobile rules (375px)
- Stack hero photo above text; keep headline and primary CTA visible without awkward clipping.
- No horizontal scroll (`scrollWidth <= innerWidth`).
