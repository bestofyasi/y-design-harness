# State & Resilience Pattern Checklist

Every interactive screen built with this pack must handle these seven states before Gate 2 review.

1. **Default:** Clean initial state with real sample data (no "Lorem ipsum").
2. **Loading:** `Skeleton` matching final geometry; disable submit during in-flight requests to prevent double bookings.
3. **Empty:** `EmptyState` explaining why nothing is shown and offering one direct next step.
4. **Error:** Inline `Field` error below the offending input + `Notice tone="danger"` for request failures. Preserve all entered input values.
5. **Disabled:** Clearly distinguishable without dropping below readable contrast; explain why a control is disabled if it isn't obvious.
6. **Long text & large text (200%):** Studio names up to 60 characters and `200%` browser zoom must wrap cleanly without overlapping or clipping buttons.
7. **Mobile (`375px`):** Zero horizontal overflow, single-column forms, minimum `44x44px` tap targets on every interactive element.
