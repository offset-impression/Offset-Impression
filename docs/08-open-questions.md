# 08 — Open Questions for OFFSET IMPRESSION

The product must not invent capabilities, specifications, certifications, prices or turnaround times.
These answers come from the business. Until then the app uses neutral placeholders, and the milestone that needs
each answer is listed.

| # | Question | Needed by | Current placeholder |
|---|---|---|---|
| Q1 | Which currency (or currencies) do you quote and invoice in? | M5 | Currency code per quotation; the editor suggests PKR and the admin can change it; tests use `XXX` (ISO "no currency") |
| Q2 | How should tax appear on quotations (inclusive/exclusive, rate(s), tax registration number shown)? | M5 | Admin enters a tax amount per quotation |
| Q3 | Standard quotation terms and validity period? | M5 | Admin types terms and validity per quotation |
| Q4 | Deposit policy: is a deposit always required? Fixed % or per quotation? | M7 | Admin enters required deposit per quotation |
| Q5 | Which payment methods do you accept, and which bank details should customers see? | M7 | Customers can report bank transfer, cash, cheque or other; bank details are entered by an admin in Settings and show “To be added” until then |
| Q6 | Which customers get credit terms, and who approves? | M7 | Admin-only flag per account |
| Q7 | For each of the six categories: real products, materials, finishes, sizes, minimum quantities, certifications you actually hold | M3 | One `[DEV SAMPLE]` product per category, in the development seed only |
| Q8 | Accepted artwork file formats and maximum file size? | M4 | Placeholders: customer enquiries allow 10 files, 50 MB each (also the `artwork` bucket limit); the website quote form allows 3 files, 25 MB each. Both accept PDF/AI/EPS/CDR/PSD/SVG/PNG/JPG/WEBP/TIFF/ZIP |
| Q9 | Do you prepare a proof for every job, or can some jobs skip proofing? | M6 | Items flagged `requires_artwork` by admin per quotation line |
| Q10 | QC checklist items per category? | M8 | Free-form checklist |
| Q11 | Delivery options: own vehicles, couriers (which), customer pickup? Delivery charged as a quotation line? | M9 | Generic methods; delivery charge as a normal line |
| Q12 | Who on your team should have **admin** vs **production** access? Do you need separate sales, QC or dispatch roles? | M2 | Two roles: admin, production |
| Q13 | Business account approvals: should some B2B customers require a specific approver for quotes above an amount? | post-MVP | Owner/approver can accept |
| Q14 | Customer languages needed (e.g. English plus another)? | M10 | English only |
| Q15 | Email sender domain and notification events wanted (and SMS/WhatsApp later)? | M10 | In-app notifications for every event. Emails (website requests; customers: quotation ready, proof ready, payment received, order dispatched) are sent through Resend once `RESEND_API_KEY` and `EMAIL_FROM` are set |
| Q16 | Brand assets: logo, colours, typography, photography? Real photos of products and samples (a phone in daylight is fine to start) | M1 | **Logo received (2026-12-11)** from the Instagram page and redrawn as a vector (`public/brand/offset-impression-mark.svg`); the accent and colour bars now use its colours. Still wanted: the original design file if one exists, and real photos |
| Q17 | Legal: privacy policy, terms of service, data retention period for artwork files? | M10 | Draft privacy policy and terms pages, clearly marked "Draft for review"; must be approved before launch |
| Q18 | Public contact details: address (and Google Maps link), phone, WhatsApp business number, email, working hours | Website | Stored in `site_settings`, all empty; the site shows "To be added" and hides the WhatsApp button |
| Q19 | Year founded and a short company story you are happy to publish (the brief says around 30 years in business) | Website | "Around 30 years"; story marked "To be added" |
| Q20 | Which industries you actually serve; any client names you have written permission to show | Website | Industries page lists apparel, perfume, pharmaceutical, consumer products and retail, marked for confirmation; no client names |
| Q21 | Should customers be told which products are made in-house and which by a partner? (The original website brief said yes; docs/01 §1 says partner routing is internal.) | Website | Not shown anywhere on the public site |
| Q22 | Who manages the `offsetimpression.com` domain, where it is registered, and any existing email on it? | Launch | Not connected |
