# 05 — Screen List (MVP)

Designed mobile-first (360 px). Customer area uses a bottom tab bar (Home · Orders · Quotes · Enquiries · Account);
admin uses a sidebar on desktop and a drawer on mobile. "M#" = milestone that delivers the screen.

## A. Public (visitor)

| # | Screen | Route | Purpose / key content | M |
|---|---|---|---|---|
| P1 | Home | `/` | What OFFSET IMPRESSION does, six service categories, "Request a quote" and "Custom request" calls to action | 3 |
| P2 | Services | `/services` | All categories | 3 |
| P3 | Category | `/services/[category]` | Category intro + product cards | 3 |
| P4 | Product detail | `/products/[slug]` | Images, description, "Request a quote" (website quote form now; signed-in product enquiry E2 from M4) | 3 |
| P5 | Custom request entry | `/custom-quote` | Explains custom requests; leads to E3 | 4 |
| W1 | Website quote request | `/quote`, `/quote/thank-you` | 3-step form for visitors without an account → `quote_requests` (QR-YYYY-#####), optional artwork upload | built |
| W2 | Company pages | `/about`, `/capabilities`, `/industries`, `/process`, `/bulk-orders`, `/contact` | Static content; every unconfirmed fact shows "To be added" | built |
| W3 | Legal drafts | `/privacy`, `/terms` | Marked "Draft for review" until approved (Q17) | built |
| P6 | Offline | `/offline` | Shown by service worker when offline | 10 |

## B. Authentication & onboarding

| # | Screen | Route | Purpose | M |
|---|---|---|---|---|
| A1 | Sign in | `/sign-in` | Email + password, or email link | 2 |
| A2 | Sign up | `/sign-up` | Name, email, password; email verification | 2 |
| A3 | Forgot / reset password | `/forgot-password` | | 2 |
| A4 | Onboarding | `/onboarding` | Choose Individual or Business; business details | 2 |

## C. Customer area

| # | Screen | Route | Purpose / key content | M |
|---|---|---|---|---|
| C1 | Dashboard | `/account` | "Needs your action" (quotes to review, proofs to approve, payments due), active orders, reorder shortcuts | 2 → 9 |
| C2 | Profile | `/account/profile` | Name, phone, password; account members (read-only) | 2 |
| C3 | Addresses | `/account/addresses` | List / add / edit / default | 2 |
| E1 | Enquiries list | `/account/enquiries` | Status chips, number, date | 4 |
| E2 | New product enquiry | `/account/enquiries/new?product=` | Product form rendered from definition, artwork upload, address, required-by | 4 |
| E3 | New custom request | `/account/enquiries/new?type=custom` | Title, description, quantity, required-by, attachments | 4 |
| E4 | Enquiry detail | `/account/enquiries/[id]` | Answers, files, status, linked quotations, cancel | 4 |
| Q1 | Quotations list | `/account/quotes` | Open / accepted / expired | 5 |
| Q2 | Quotation detail | `/account/quotes/[id]` | Lines, totals, deposit, validity, terms; **Accept** (address, PO ref) / **Decline**; revision history | 5 |
| O1 | Orders list | `/account/orders` | Status, total, next action | 6 |
| O2 | Order detail — overview | `/account/orders/[id]` | Status tracker, timeline (order_events), items, totals, delivery address | 6 |
| O3 | Order detail — artwork | `/account/orders/[id]/artwork` | Per item: version list, preview/download, **Approve** / **Request changes**, upload revised file | 6 |
| O4 | Order detail — payments | `/account/orders/[id]/payments` | Amount due / deposit, payment records, **Report a payment** with proof | 7 |
| O5 | Order detail — delivery | `/account/orders/[id]/delivery` | Shipments, carrier, tracking link, proof of delivery | 9 |
| O6 | Reorder | action on O1/O2 | Confirm items + notes → creates reorder enquiry (E4) | 9 |
| N1 | Notifications | `/account/notifications` | In-app notifications | 10 |

## D. Admin dashboard (staff)

🔑 = admin only; others available to production staff too.

| # | Screen | Route | Purpose / key content | M |
|---|---|---|---|---|
| D1 | Work queues | `/admin` | Counts + lists: new enquiries, drafts, awaiting customer, payments to verify, ready to start, in production, QC pending, ready to dispatch | 2 → 9 |
| D2 | Enquiry inbox | `/admin/enquiries` | Filter by status/category; search by number/customer | 4 |
| D3 | Enquiry detail | `/admin/enquiries/[id]` | Answers vs form snapshot, files, internal notes, mark under review/close, **Create quotation** 🔑 | 4 |
| D4 | Quotations list 🔑 | `/admin/quotes` | | 5 |
| D5 | Quotation editor 🔑 | `/admin/quotes/[id]` | Lines, discount, tax, deposit, validity, terms, turnaround note; **internal cost panel** per line (route, partner, unit cost, margin shown to admin only); Issue; Revise; Withdraw; accept on behalf | 5 |
| D6 | Orders list | `/admin/orders` | Filter by status, gates (artwork ✓/✗, payment ✓/✗) | 6 |
| D7 | Order detail | `/admin/orders/[id]` | Gates panel, timeline, items, **upload proof**, approval history, payments, jobs, shipments, internal notes, status actions (validated) | 6 → 9 |
| D8 | Payments queue 🔑 | `/admin/payments` | Pending verification; verify / reject; record payment; authorize / revoke | 7 |
| D9 | Production board | `/admin/production` | Jobs by status, due dates, assignee, route | 8 |
| D10 | Job card | `/admin/production/jobs/[id]` | Specs, pinned artwork, instructions, quantities, partner, status actions | 8 |
| D11 | Job card print | `/admin/production/jobs/[id]/print` | Print-optimised A4 job card with order/job numbers and artwork reference | 8 |
| D12 | QC record | `/admin/quality/[jobId]` | Checklist, quantities, result, notes, photos; history | 8 |
| D13 | Dispatch | `/admin/dispatch` | Ready-for-dispatch orders; create shipment; update status; proof of delivery | 9 |
| D14 | Catalogue 🔑 | `/admin/catalogue` | Categories & products CRUD, images, activation | 3 |
| D15 | Enquiry form builder 🔑 | `/admin/catalogue/products/[id]/form` | Add/reorder fields, types, options; live preview | 3 |
| D16 | Customers | `/admin/customers` & `[id]` | Accounts, members & roles 🔑, credit terms 🔑, history | 2 / 7 |
| D17 | Partners 🔑 | `/admin/partners` | Approved production partners | 8 |
| D18 | Staff 🔑 | `/admin/staff` | Invite staff, set role, deactivate | 2 |
| D19 | Audit log 🔑 | `/admin/audit` | Filter by table/record/actor; before/after diff | 10 |

Total: 6 public, 4 auth, 16 customer, 19 admin screens (45).
