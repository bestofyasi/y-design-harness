# Fieldhouse UX Context (`ux.md`)

Durable, product-wide UX constraints for the **Fieldhouse** sample pack.
Keep this file short and testable. Do not paste raw interview transcripts or persona bios here.
*(Note: Entries below are sample defaults for the public template. Replace them with your own verified research and real `High` / `Medium` / `Low` / `Assumption` confidence tags when swapping in a private pack.)*

## 1. Research constraints
- **R-UX1:** You **must-not** ask for billing details or account creation before showing open studio times and the full price.
  - **Source:** Sample default (replace with your own study or PR link)
  - **Confidence:** Sample default (replace with `High` / `Medium` / `Low` from your own research)
  - **Check:** `human`
- **R-UX2:** You **must** preserve entered form fields (date, time slot, contact details) if validation fails or the user navigates back to compare studios.
  - **Source:** Sample default (replace with your own study or PR link)
  - **Confidence:** Sample default (replace with `High` / `Medium` / `Low` from your own research)
  - **Check:** `human`
- **R-UX3:** You **must** cap the initial booking form to essential fields only (date, duration, name, email, optional shoot note).
  - **Source:** Sample default (replace with your own study or PR link)
  - **Confidence:** Assumption (validate in first user test; replace with `High` / `Medium` / `Low`)
  - **Check:** `human`

## 2. Domain glossary
Use the exact user terms below in UI copy and labels. Unambiguous terms are enforced automatically in `Gate 1` (`forbidden.json`); code-ambiguous words (`room`, `order`, `admin`, `delete`, `remove`) are checked in `Gate 2` to avoid false positives in TSX/CSS.

| Use this term | Do not use | Gate | Reason |
|---|---|---|---|
| `studio` | `venue`, `facility` | Gate 1 (lint) | Creators search and compare by studio name and light. |
| `studio` | `room` | Gate 2 (review) | Avoids false positives in layout/code identifiers. |
| `booking` | `reservation`, `ticket` | Gate 1 (lint) | One consistent word across landing, form, and confirmation. |
| `booking` | `order` | Gate 2 (review) | Avoids false positives with CSS/Tailwind `order-*` classes. |
| `host` | `vendor` | Gate 1 (lint) | Matches direct human contact on site. |
| `host` | `admin`, `operator` | Gate 2 (review) | Avoids false positives in route or code names. |
| `cancel booking` | `delete`, `void`, `remove` | Gate 2 (review) | Makes the real-world consequence plain; avoids JS keyword false positives. |

## 3. Interaction defaults (Gate 2 reviewed)
- **Confirm vs undo:** Non-destructive edits (changing date or time slot) apply immediately without a confirmation modal. Destructive actions (`cancel booking`) require a clear inline confirmation naming what will be lost and any cutoff window.
- **Validation timing:** Validate on field blur and on submit. Never show red error messages while the user is still typing their first attempt.
- **Error wording:** Plain language in two parts: what went wrong + the exact next step (e.g. "That time slot was just taken. Pick another open time below.").
- **Information density:** Optimize for occasional bookers (a few times a quarter): one clear decision per section, no dense multi-pane admin tables on guest flows.

## 4. User model
- **Primary users:** Independent photographers, filmmakers, and small creative teams booking a daylight studio for half-day or full-day shoots.
- **What they care about:** Light direction, floor space, clear total cost, and fast confirmation without phone tag.
- **What breaks trust:** Hidden fees, vague "luxury" marketing copy, broken mobile date pickers, and forms that wipe inputs on error.

## 5. World conditions (context of use)
- **Mobile on the move:** Often booked one-handed on a phone between shoots or on transit; all interactive controls must meet the 44px minimum tap target and avoid horizontal overflow at 375px.
- **Interrupted mid-task:** Users pause to check a client's calendar or crew availability; form state must survive tab switches and back navigation.
- **Variable connectivity:** Slow or flaky mobile data requires explicit loading skeletons and a retryable error state without losing entered data.
