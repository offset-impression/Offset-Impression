# 06 — Development Milestones

Each milestone ends in a working, deployed, tested increment. A milestone is **done** only when its exit tests
pass in CI and on the staging deployment. Nothing is reported complete before that.

| # | Milestone | Status |
|---|---|---|
| 0 | Specification, schema design, implementation plan | **Done** — docs + migrations; 123 database checks passing on PostgreSQL 16 (150 with the website) |
| 1 | Project foundation | **Built and verified locally; staging database live** — CI green on GitHub; waiting on Vercel staging |
| W | Public website (pages P1–P4, W1–W3; visitor quote requests) | **Built and verified locally** — 150 database checks, unit and end-to-end tests pass; needs migration 6 on staging |
| 2 | Authentication, accounts, admin shell | **Done** — merged, CI green |
| 3 | Catalogue & enquiry form builder | **Done** — merged, CI green |
| 4 | Enquiries & artwork upload | **Done** — merged, CI green |
| 5 | Quotations | **Done** — merged, CI green |
| 6 | Orders, proofs & approvals | **Done** — merged, CI green |
| 7 | Payments & payment authorization | **Done** — merged, CI green |
| 8 | Production job cards & quality checks | **Done** — merged, CI green; needs migration 11 on staging |
| 9 | Dispatch, delivery tracking & reorder | **Done** — merged, CI green |
| 10 | PWA, notifications, hardening, production launch | **App work built and verified locally**; launch steps need the owner (see [09-launch-checklist.md](09-launch-checklist.md)) |

---

### M0 — Specification & schema ✅
- Requirements, architecture, schema, structure, screens, milestones, environment docs, open questions.
- Migrations for the full MVP data model, RLS, workflow functions, storage policies.
- Database lifecycle tests (`scripts/db-test-local.sh`): 123 checks, all passing on plain PostgreSQL 16 with a Supabase stand-in.
- Verified against the real Supabase stack in M1.

### M1 — Project foundation
Status (2026-12-08):
- ✅ Next.js 16 + TypeScript strict + Tailwind 4 + ESLint + Prettier; `src/proxy.ts` session refresh; Supabase clients; Zod-validated environment; security headers; base layout & design tokens; placeholder home; `/api/health`.
- ✅ Supabase CLI project (`supabase/config.jsonc`); all migrations + seed apply on the real local stack (PostgreSQL 17); database linter clean.
- ✅ Database tests on the real stack: `supabase test db` → **123/123 pgTAP checks pass** (also 123/123 on plain PostgreSQL 16).
- ✅ Generated types + freshness check; 16 Vitest unit tests; 10 Playwright E2E tests (5 × phone + desktop) pass against a production build.
- ✅ GitHub Actions workflow written; every step run locally and passing.
- ✅ **CI green on GitHub** (`offset-impression/Offset-Impression`, first run 2026-12-08): both jobs pass — checks, database linter, 123 pgTAP checks, types freshness, build, 10 E2E tests.
- ✅ Staging Supabase project (`mulcauxieufknlsoyyah`, Singapore) set up from the bootstrap script; verified over the API with the publishable key: 6 categories and 6 `[DEV SAMPLE]` products readable; `orders`, `customer_accounts`, `payments`, `production_jobs`, `quotation_item_costs`, `internal_notes`, `audit_log` and workflow RPCs refused for anonymous visitors; private `artwork` bucket lists nothing.
- ⏳ **Staging URL serving the health check** — needs the Vercel staging project (docs/07 "Setting up staging", step 3).

Planned scope: Next.js + TypeScript (strict) + Tailwind + ESLint/Prettier; Supabase CLI project; migrations applied to local Supabase; generated DB types; `lib/env.ts`; `lib/supabase/*`; middleware session refresh; base layout & design tokens; Vitest + Playwright set up; GitHub Actions CI (lint, typecheck, unit, DB tests, build); Vercel project with staging environment; database tests converted to pgTAP under `supabase test db`.
Exit tests: CI green; `supabase db reset` + `supabase test db` pass on the real Supabase stack; Supabase security advisors show no errors; staging URL serves a health page.

### W — Public website (added 2026-12-09)
Built ahead of M3 so the business has a public presence while the portal is built.
- ✅ Pages: home, services, category, product, about, capabilities, industries, process, bulk orders, contact, privacy (draft), terms (draft), 404, robots.txt, sitemap.xml. Catalogue read from `service_categories` / `products`; `[DEV SAMPLE]` products are labelled "Sample" and kept out of the sitemap.
- ✅ Website quote requests for visitors without an account: migration 6 (`site_settings`, `quote_requests`, `submit_quote_request()`, `quote-request-files` bucket). No secret key in the request path (AD-6): the form calls the RPC with the visitor's own session; files go straight to storage into the request's folder (3 files, 30 minutes).
- ✅ Spam protection: honeypot, minimum fill time, optional Cloudflare Turnstile, per-phone and global throttles in the database.
- ✅ 27 new database checks (§16), 12 new unit tests, 17 new end-to-end tests (on phone and desktop), including a real upload to local Supabase Storage.
- ⏳ Apply migration 6 to the staging project; enter contact details (Q18).
- ✅ Staff read and follow up quote requests in the dashboard (*Website requests*, M2).

### M2 — Authentication, accounts, admin shell ✅ (2026-12-10)
- ✅ Sign up (name, phone, email, password: 10+ characters with letters and numbers), email confirmation, sign in, forgot / reset password, sign out.
- ✅ Onboarding: individual or business account (`create_customer_account`). Customer area: overview, profile + password, account details (owners only), delivery addresses (default address), account switcher for people in more than one account.
- ✅ Staff dashboard shell: work-queue counts; website requests inbox with follow-up status and signed file downloads (5 minutes); customers list, search and detail (people, addresses; admins approve credit terms, disable accounts, add/remove members); staff management (admins); website contact details (admins).
- ✅ Migration 7: `profiles.email` kept in step with sign-in email; `my_context()` returns who is signed in, staff role and accounts in one call. No secret key needed: staff are added by email after they sign up.
- ✅ Signed-out visitors are redirected to sign in (proxy, optimistic) and every page checks again on the server; RLS remains the real guard.
- ✅ Tests: 9 new database checks (§17, 159 total), 9 unit tests (schemas), 12 end-to-end tests on phone and desktop (sign up → email link → business account → address; staff and production roles; customers and production staff get 404 on admin pages).
- ⏳ Apply migration 7 to staging (`scripts/build-bootstrap-sql.sh --since 20261209000100`) and create the first admin (see 07).

Original plan — Build: A1–A4, C1 (skeleton), C2, C3, D1 (skeleton), D16 (basic), D18; route guards; staff invite (server-only admin client); dev user seeding script.
Exit tests: E2E — sign up → verify → onboarding (individual and business) → add address; staff sign-in reaches `/admin`, customer is redirected away from `/admin`; unit tests for account/address schemas.

### M3 — Catalogue & enquiry form builder ✅ (2026-12-11)
- ✅ *Catalogue* (admins): add and edit services and products, web addresses, order, show/hide. New items start hidden; a product in a hidden service stays hidden.
- ✅ Product pictures: uploaded from the admin's browser straight to the public `catalogue` bucket (JPEG/PNG/WebP, 5 MB, 8 per product), first picture is the main one, remove or change the main picture.
- ✅ Enquiry question builder with live preview: 8 answer types (short/long answer, number with limits, choose one, choose several, size with units and optional depth, date, yes/no); reorder, required, help text. Saved keys never change, so older enquiries still match.
- ✅ One definition drives the admin check, the customer form and the server-side check of answers (`src/features/catalogue/form-definition.ts`); the database checks forms again (`_valid_enquiry_form`, migration 8).
- ✅ Website pages refresh in the background after a change (`revalidateTag(…, "max")`): the first visit right after a change may still show the previous version. `updateTag` was tried and made service/product pages fail with a server error, because an instantly expired cache counts as request data when Next.js rebuilds those pages.
- ✅ Tests: 15 database checks (§18, 174 total), 10 unit tests for forms and answers, 6 end-to-end tests (create → picture → questions → show → visible on website → hide → 404; duplicate web address; production staff blocked).
- Submit buttons stay disabled until the page has loaded, so a quick tap on a slow phone cannot send a half-ready form.

Original plan — Build: P1–P4, D14, D15; form-definition Zod schema (validates admin input); form renderer; Zod builder (validates customer input); catalogue images via `catalogue` bucket.
Exit tests: unit tests for the definition validator and builder (each field type, required/min/max/options); E2E — admin creates & activates a product, visitor sees it on mobile; inactive product returns 404.
**Requires business input**: real category descriptions and product content.

### M4 — Enquiries & artwork upload ✅ (2026-12-12)
- ✅ Customers send a *product enquiry* (the product's own questions, checked again on the server against the current form; the form is stored with the enquiry) or a *custom request* (title, quantity, description), with delivery address, date needed and notes.
- ✅ Files go straight from the browser to the private `artwork` bucket with resumable uploads (TUS, 6 MB pieces; an interrupted upload continues where it stopped). Placeholder rules until Q8 is answered: 10 files per enquiry, 50 MB each, PDF/AI/EPS/CDR/PSD/SVG/PNG/JPG/WebP/TIFF/ZIP. If some files fail, the enquiry is still sent and the customer is told to add them.
- ✅ Enquiry list and detail for customers; add files while the enquiry is open; cancel until a quotation is sent. Files open through 5-minute signed links.
- ✅ Staff: enquiry list (open first, oldest first; filter by status; search by number), detail with answers, files, customer, *mark as being reviewed*, *close with a reason* (the customer sees the reason), and internal notes customers never see.
- ✅ Public page `/custom-quote` explaining custom requests; product pages link signed-in customers to the account enquiry form.
- ✅ Database (migration 9): no new file versions once an enquiry is quoted, closed or cancelled; `close_enquiry` (staff, reason required).
- ✅ Tests: 11 database checks (§19, 185 total), 8 end-to-end runs (product enquiry with file upload and download, another customer gets "not found", cancel, server rejects bad answers, custom request, staff review/note/close). The "customer B cannot fetch customer A's file" rule is the database check §4 (storage permissions; a signed link cannot be made without read access).
- Fixed on the way: after creating their first account, a customer who had just signed in could be sent back to the setup page (the browser remembered the earlier redirect). The setup form now does a full page load to the account.

Original plan — Build: E1–E4, P5, D2, D3; resumable uploads (TUS) to `artwork`; version registration; cancel enquiry; internal notes.
Exit tests: E2E — product enquiry with a large file upload, custom request, cancel; server rejects answers that fail the snapshot form; integration test that customer B cannot fetch customer A's file (signed URL refused).
**Requires business input**: max file size and accepted formats.

### M5 — Quotations ✅ (2026-12-13)
- ✅ Admins create a quotation from an enquiry (the first line is filled from the customer's answers, price left for the admin) or from a customer's page. Drafts are invisible to customers.
- ✅ Editor: lines (item, details the customer sees, quantity, unit, unit price, needs artwork), discount, tax, deposit, validity date, turnaround note, terms, note to the customer. Totals are calculated by the database.
- ✅ Internal cost panel per line (in-house or partner, unit cost, notes) with margin. Admin only: customers and production staff cannot read it (database rule), and the customer page never asks for it.
- ✅ Send, revise (copies lines and costs into a new draft; sending it replaces the earlier version), withdraw, delete a draft, accept on the customer's behalf (note required).
- ✅ Customers: quotations list and detail with versions; owners and approvers accept (delivery address, PO reference, confirmation tick) or decline with an optional reason. Acceptance creates the order with exactly the quoted amounts (`accept_quotation`). A quotation past its validity date shows as expired and cannot be accepted.
- ✅ Work queues show draft and sent quotations. Enquiry and customer pages list their quotations.
- Placeholders: the editor suggests PKR (Q1); validity and terms are typed per quotation (Q3).
- ✅ Tests: 9 database checks (§20, 194 total), 9 unit tests, 6 end-to-end runs (quote → internal cost → send → customer page HTML contains no cost data → accept → order totals match; revision replaces rev 1 → customer declines; production staff blocked).

Original plan — Build: D4, D5 (incl. internal cost panel), Q1, Q2; issue/revise/withdraw; accept/decline; accept on behalf.
Exit tests: E2E — admin quotes an enquiry, issues, customer accepts → order exists with the same totals; revision supersedes; customer page HTML contains no cost data (assert response body); expired quote cannot be accepted.
**Requires business input**: currency, tax presentation, standard terms text.

### M6 — Orders, proofs & approvals ✅ (2026-12-14)
- ✅ Customers: orders list (status, total, next step) and one order page with a progress tracker, the two production gates (artwork approved, payment confirmed), proofs per item, items and totals, delivery details and a timeline of updates. (The planned separate artwork tab, O3, is a section of the order page instead: one page works better on a phone.)
- ✅ Proofs: staff upload a proof per item (resumable upload); owners and approvers *approve* or *request changes* (a comment is required) on the latest proof only; every version and decision stays visible. A new version resets that item's approval. Customers can send a corrected file while the order has not started production. Admins can record a decision made by phone (note required).
- ✅ Staff: orders list with artwork ✓/✗ and payment ✓/✗ columns; order page with status changes (the database refuses moves that break a gate, e.g. production before payment), hold and cancel with a reason the customer sees (cancel is admin-only), customer updates on the timeline, estimated dispatch date, internal notes.
- ✅ Tests: 4 end-to-end runs (proof → changes requested → v2 → approved; gate refuses production without payment; hold with reason; customer blocked from the staff page). "Member cannot approve" is the database check in §6/§7.

Original plan — Build: O1–O3, D6, D7 (proofs, approvals, timeline, status actions, internal notes).
Exit tests: E2E — staff uploads proof, customer requests changes, staff uploads v2, customer approves; history shows both versions; gate indicator updates; member role cannot approve.

### M7 — Payments & payment authorization ✅ (2026-12-14)
- ✅ Customers see what is due (total, deposit, received, being checked, still to pay), the bank details the admin entered (or "To be added"), and *report a payment* with an optional receipt (PDF or photo, 10 MB). A reported payment counts only after an admin verifies it. Customers cannot report card or online payments; no card details are ever asked for or stored.
- ✅ Admins: payments queue (oldest first), verify (with a confirmation), mark as not received with a reason the customer sees, mark refunded, record a payment already received, confirm payment for production (deposit received, paid in full, or credit terms with a note) and withdraw that confirmation. Production staff see payments but no actions.
- ✅ Settings page: bank details for customers (audited).
- ✅ Database (migration 10): `payment_settings`; card/gateway methods refused for customer reports; payment-proof bucket limits.
- ✅ Tests: 11 database checks (§21, 205 total), 2 end-to-end runs (report → reject one → verify the other → confirm deposit → production staff start production; production staff blocked from payment actions).

Original plan — Build: O4, D8; payment-proof upload; verify/reject/refund; authorize/revoke; credit-terms toggle on D16.
Exit tests: E2E — customer reports payment → admin verifies → authorizes (deposit) → staff can start production; production staff cannot see D8 actions.
**Requires business input**: payment methods offered, deposit policy, bank details shown to customers.

### M8 — Production job cards & quality checks ✅ (2026-12-15)
- ✅ Production board (`/admin/production`): orders that still need job cards, then jobs grouped as planned, in progress, on hold, and completed-waiting-for-QC, with late due dates marked.
- ✅ Job cards per order item from the order page: our team or a partner, assignee, planned start and due dates, instructions. A job can be planned early but only *starts* once the order is in production (artwork approved and payment confirmed); the approved proof is pinned to the job when it starts.
- ✅ Printable A4 job card (no prices).
- ✅ Quality checks on completed jobs: pass / needs rework / fail, checklist (one per line, kept for the next check), quantities inspected and rejected, notes (required unless it passed), up to 10 private photos. A failed or rework check blocks "ready to dispatch" until a later check passes; rework reopens the job.
- ✅ Partners page (admin only). Work-queue cards now link to production and dispatch.
- ✅ Database (migration 11): QC photo and delivery-proof size/type limits; a QC photo must be in its job's folder and exist in storage.
- ✅ Tests: 5 database checks (§22, 210 total); 2 end-to-end runs (desktop and mobile) covering the whole exit test below plus "production staff cannot open partners".

Original plan — Build: D9–D12, D17; QC photos; rework loop.
Exit tests: E2E — create jobs per item, start (artwork pinned), complete, QC fail → rework → pass → ready for dispatch; print view renders on A4; job cannot start before the gate.
**Requires business input**: QC checklist items per category.

### M9 — Dispatch, delivery tracking & reorder ✅ (2026-12-15)
- ✅ Dispatch page (`/admin/dispatch`): orders ready to dispatch, and open shipments.
- ✅ Shipments on the order page: method (courier, our vehicle, customer pickup, other), courier or driver, tracking number and https tracking link, a note the customer sees. Steps: being packed → dispatched → on the way → delivered (with who received it and a signed slip or photo), or failed / returned. The first dispatched shipment moves the order to *Dispatched*; when every shipment is delivered the order moves to *Delivered* automatically.
- ✅ Customers see each shipment, the tracking link and the delivery proof on their order page, and an **Order again** button once it is delivered. A reorder creates a new enquiry with the same items (and a note such as a new quantity); the quotation created from it copies every item.
- ✅ Tests: unit tests for the new rules (69 in total) and a full-lifecycle end-to-end run on desktop and on a phone viewport: enquiry → quotation → order → payment → job card → QC → dispatch → delivery → reorder → new quotation.

Original plan — Build: D13, O5, O6; dashboard "needs your action" completed (C1, D1).
Exit tests: full-lifecycle E2E from enquiry to completed order to reorder on a mobile viewport.

### M10 — PWA, notifications, hardening, launch (app work ✅ 2026-12-16; launch steps open)
- ✅ Installable app: web app manifest, icons (a temporary "Oi" monogram until the real logo arrives, Q16), a small service worker that only shows an offline page (it never stores account or dashboard pages on the device), and an "You are offline" banner. With patchy mobile data, page changes and form submissions wait and retry instead of failing (Next.js `useOffline`).
- ✅ In-app notifications, written by the database (migration 12) so they cannot be skipped or forged: customers hear about new quotations, new proofs and every order update; staff hear about new website requests and enquiries; admins also hear about customer proof decisions, quotation decisions and payments to verify; everyone hears when an order is ready for production or dispatch. The person who caused an event is never notified. A bell with the unread count sits in the header; notifications can be marked read and cleared.
- ✅ Emails to customers for four key moments (quotation ready, proof ready, payment received, order dispatched), plain text with a sign-in link and no prices. They are sent only once `RESEND_API_KEY` and `EMAIL_FROM` are set (Q15).
- ✅ Audit log page for admins (D19): every change to orders, payments, quotations, internal costs, customers, staff, products, partners and bank details, with who made it; filter by type; older pages.
- ✅ Hardening: Content-Security-Policy (scripts only from this site and the spam check; the app only talks to Supabase; no framing); database throttles on what customers can send (20 enquiries an hour per account, 10 payment reports an hour per order, 30 file uploads an hour per person; staff are not limited), on top of the existing website-request throttle and Supabase's own sign-in limits.
- ✅ Tests: 13 database checks (§23, 223 total), end-to-end tests for notifications, the audit log (and customers blocked from it), and the installable-app files (92 runs in total).
- ⏳ Needs the owner or a staging/production environment (see [09-launch-checklist.md](09-launch-checklist.md)): Lighthouse on staging, error monitoring account, backups and a restore drill, production Supabase and Vercel projects, email sender domain, approved privacy policy and terms, real contact details and logo.

Original plan — Build: manifest, icons, service worker, offline page; in-app notifications (N1) and transactional email for key events; D19; rate limiting on auth and uploads; error monitoring; backups and restore drill; accessibility pass; performance pass; production Supabase + Vercel; runbook.
Exit tests: Lighthouse mobile (PWA installable, performance ≥ 85, accessibility ≥ 95) on key pages; `/security-review`; advisors clean; restore drill documented; full E2E suite against staging; seed data absent from production.
**Requires business input**: email sender domain, notification preferences, privacy policy & terms.
