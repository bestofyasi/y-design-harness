# Template: Studio Booking Flow (`/book`)

Load on demand via `harness context booking-flow`.

## Layout
- **Desktop (`1440px`):** 2-column grid (`8 / 4`). Left column holds the booking form (`Field` inputs). Right column holds a single sticky `Panel` with `SummaryList` (selected studio, date, duration, itemized rate, total) and the single `Button variant="primary"` (`Request booking`).
- **Mobile (`375px`):** Single column. Form inputs first, followed by the `SummaryList` total and full-width `Button variant="primary"` directly beneath.

## Required fields (capped per `ux.md` R-UX3)
1. Date (`Field type="date"`)
2. Time block (`Field` radio/select: Morning 4h, Afternoon 4h, Full day 8h)
3. Full name (`Field type="text"`)
4. Email (`Field type="email"`)
5. Shoot notes (`Field` optional textarea, clearly labeled `(optional)`)

## Required states (all 5 must be reachable via `?state=` for Gate 1 screenshots)
- `default`: Open time blocks shown, total calculated live, `Request booking` enabled.
- `loading`: `Skeleton` placeholders for time blocks and summary; submit button disabled with "Checking times..." label.
- `empty`: `EmptyState` ("No open times on this date") with `Button variant="secondary"` ("Pick another date").
- `error`: Inline `Field` errors on invalid inputs + top `Notice tone="danger"` for server/network errors; all user inputs preserved.
- `success`: `Notice tone="success"` with booking reference (`FH-2048`), `SummaryList` recap, response-time note ("Host confirms within 2 hours"), and `Button variant="secondary"` (`Change or cancel booking`).
