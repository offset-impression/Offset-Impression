# 08 — Open Questions for OFFSET IMPRESSION

The product must not invent capabilities, specifications, certifications, prices or turnaround times.
These answers come from the business. Until then the app uses neutral placeholders, and the milestone that needs
each answer is listed.

| # | Question | Needed by | Current placeholder |
|---|---|---|---|
| Q1 | Which currency (or currencies) do you quote and invoice in? | M5 | Currency code per quotation; tests use `XXX` (ISO "no currency") |
| Q2 | How should tax appear on quotations (inclusive/exclusive, rate(s), tax registration number shown)? | M5 | Admin enters a tax amount per quotation |
| Q3 | Standard quotation terms and validity period? | M5 | Admin types terms and validity per quotation |
| Q4 | Deposit policy: is a deposit always required? Fixed % or per quotation? | M7 | Admin enters required deposit per quotation |
| Q5 | Which payment methods do you accept, and which bank details should customers see? | M7 | Generic method list; no bank details shown |
| Q6 | Which customers get credit terms, and who approves? | M7 | Admin-only flag per account |
| Q7 | For each of the six categories: real products, materials, finishes, sizes, minimum quantities, certifications you actually hold | M3 | One `[DEV SAMPLE]` product per category, in the development seed only |
| Q8 | Accepted artwork file formats and maximum file size? | M4 | No bucket limits set |
| Q9 | Do you prepare a proof for every job, or can some jobs skip proofing? | M6 | Items flagged `requires_artwork` by admin per quotation line |
| Q10 | QC checklist items per category? | M8 | Free-form checklist |
| Q11 | Delivery options: own vehicles, couriers (which), customer pickup? Delivery charged as a quotation line? | M9 | Generic methods; delivery charge as a normal line |
| Q12 | Who on your team should have **admin** vs **production** access? Do you need separate sales, QC or dispatch roles? | M2 | Two roles: admin, production |
| Q13 | Business account approvals: should some B2B customers require a specific approver for quotes above an amount? | post-MVP | Owner/approver can accept |
| Q14 | Customer languages needed (e.g. English plus another)? | M10 | English only |
| Q15 | Email sender domain and notification events wanted (and SMS/WhatsApp later)? | M10 | In-app only |
| Q16 | Brand assets: logo, colours, typography, photography? | M1 | Neutral design tokens |
| Q17 | Legal: privacy policy, terms of service, data retention period for artwork files? | M10 | None published |
