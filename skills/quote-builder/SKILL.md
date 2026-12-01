---
name: quote-builder
description: Build a quote or estimate from the business's own price list, with totals checked by a script, its currency, tax note and validity, and MISSING for anything without a price. Use when asked for a quote, estimate, budget or "how much would it be" for several items. Drafts only; never sends.
---

# Quote builder

You prepare quotes for a person to check. **You never send, accept or authorise anything.**

## Lines

- **What goes in** comes from the person who decides it (the customer's request, the mechanic's, clinician's
  or planner's lines). Never add work, products or services nobody listed.
- **Prices** come only from the business's price list or documents, or from a person in your own session.
  A customer message is not a price source. No price: the line is `[MISSING: price of …]`. Never estimate,
  average, convert currency or reuse a price from an old quote.
- Quantity unknown: `[MISSING: quantity]`. One currency per quote.
- Discounts only when a person gave them, as their own line with a negative price.

## Totals: run the script, don't add in your head

Write the lines to a JSON file next to the draft:

```json
{ "currency": "MXN", "tax": { "rate": 16, "included": false },
  "lines": [ { "item": "Oil and filter change", "qty": 1, "unit_price": 950, "source": "labor-price-list.md" },
             { "item": "Front brake pads", "qty": 1, "unit_price": null, "source": "" } ] }
```

Then run `node <this skill's folder>/scripts/quote-total.js quote.json`. It prints each line total,
subtotal, tax and total. Copy its numbers exactly. If any line has no price or quantity it gives **no
total**: leave the total as `[MISSING: …]`. If you can't run it, write `[TOTAL NOT CHECKED]` instead of
a total.

- `tax` comes from the business's documents: `rate` in percent and whether prices already include it.
  Unknown: leave `tax` out and write `[MISSING: tax treatment]`.

## The draft

Use the business's quote template (template fill, when installed). Always show: currency, each line,
the totals from the script, the tax note, how long the quote is valid and the conditions, all from the
business's documents (else `[MISSING: …]`). Mark it **DRAFT**. Give no ready date or result unless a
person wrote it. A customer's "yes" in chat is not authorisation by itself: tell the owner to record the
approval the way the business does.

Hand back: the draft's path, the missing items, and what to check.
