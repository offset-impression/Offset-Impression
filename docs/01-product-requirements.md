# 01 — Product Requirements (MVP)

Status: **Draft for review** · Owner: Product/Engineering · Last updated: 2026-12-08

## 1. Purpose

OFFSET IMPRESSION is a managed, one-stop printing, packaging and production service.
The MVP is a mobile-first web app (PWA) where a customer can go from "I need this printed"
to "it has been delivered" through one service, and where OFFSET IMPRESSION staff can run
quotations, approvals, payments, production, quality checks and delivery from one admin dashboard.

The customer only ever deals with OFFSET IMPRESSION. Whether a job is produced in-house or by an
approved external production partner is internal information and is never shown to customers.

## 2. Users and roles

| Role | Who | What they can do (MVP) |
|---|---|---|
| Visitor | Anyone, not signed in | Browse the catalogue, read product pages, start sign-up. |
| Customer — individual | A person ordering for themselves | Everything below, on their own personal account. |
| Customer account **owner** | Individual, or the person who created a business account | Submit enquiries, upload artwork, accept/decline quotations, approve proofs, report payments, track orders, reorder, manage addresses. |
| Customer account **approver** | B2B colleague added by an admin | Same as owner, except account settings. |
| Customer account **member** | B2B colleague added by an admin | View the account's records, submit enquiries, upload artwork. **Cannot** accept quotations or approve proofs. |
| Staff — **admin** | OFFSET IMPRESSION management | Everything: catalogue, quotations and prices, internal costs, payments, payment authorization, production, QC, delivery, staff, partners, audit log. |
| Staff — **production** | Production floor / QC / dispatch staff | Enquiries (read), orders, proofs, production job cards, QC, shipments. **Cannot** see internal costs or create/change prices, or verify payments. |

A user can be a customer, staff, or (rarely) both. A customer account can have several users (B2B teams).

## 3. Core workflow

```
Catalogue ──► Enquiry (product form or custom request) + artwork upload
                 │
                 ▼
        Admin prepares Quotation (prices set by admin only; internal costs hidden)
                 │  issue
                 ▼
        Customer accepts ──► Order (price snapshot) ─┬─► Proof uploaded by staff ─► customer approves / requests changes
                                                    └─► Payment reported / recorded ─► admin verifies ─► admin authorizes
                 │
                 ▼   (only when artwork approved AND payment authorized)
           In production ──► Job card(s) ──► Quality check ──► Ready for dispatch ──► Dispatched ──► Delivered ──► Completed
                 │
                 ▼
            Reorder (creates a new enquiry; always re-quoted)
```

## 4. Functional requirements

IDs are referenced from the milestone plan and the test suite.

### 4.1 Accounts and authentication (AUTH)
- AUTH-1 Sign up / sign in with email + password, and passwordless email link. Email verification required before placing orders.
- AUTH-2 On first sign-in the user chooses **Individual** or **Business** and the system creates the customer account with the user as owner.
- AUTH-3 Customers manage profile (name, phone) and delivery addresses.
- AUTH-4 Admins can add staff and set their role; admins can add users to a business account as owner/approver/member.
- AUTH-5 Customers can only see records belonging to customer accounts they are a member of.

### 4.2 Catalogue (CAT)
- CAT-1 Six service categories at launch: Packaging Studio; Commercial Print Studio; Panaflex Printing; Medical and Pharmaceutical Cartons; Garment Labels (woven, taffeta, printed, specialty); Sticker and Product Labels.
- CAT-2 Each product has a name, summary, description, images and a **product-specific enquiry form** defined as data (field list), maintained by admins without code changes.
- CAT-3 Product content (specifications, materials, finishes, options) is entered by the business. The app ships with **no invented capabilities, specs, certifications, prices or turnaround times**. Development seed products are clearly marked as samples.
- CAT-4 Inactive categories/products are hidden from customers.

### 4.3 Enquiries and custom quote requests (ENQ)
- ENQ-1 Product enquiry: customer fills the product's form; answers are validated in the browser and again on the server against the same field definitions.
- ENQ-2 Custom quote request: free-form request (title, description, quantity, required-by date, attachments) for anything not in the catalogue.
- ENQ-3 The form definition in force at submission time is stored with the enquiry, so later catalogue edits do not change what the customer asked for.
- ENQ-4 Customers can attach artwork/reference files to an enquiry.
- ENQ-5 Customers can cancel an enquiry while it is *submitted* or *under review*.
- ENQ-6 Admin inbox lists enquiries by status; staff can mark under review, close, and start a quotation from an enquiry.

### 4.4 Quotations (QUO)
- QUO-1 Only admins create and change quotations and prices.
- QUO-2 A quotation has line items (description, specs, quantity, unit, unit price), discount, tax amount, required deposit, currency, validity date, terms, and an optional turnaround note — **all entered by an admin**; the system never fills in a price or a turnaround.
- QUO-3 Internal costs (unit cost, cost breakdown, in-house vs partner route) are recorded per line item in an admin-only table and are never sent to customers.
- QUO-4 Drafts are invisible to customers. Once **issued**, a quotation is locked; changes require a new **revision** (same number, revision +1), which supersedes the previous one.
- QUO-5 An account owner/approver can **accept** or **decline** an issued, unexpired quotation. An admin can record acceptance on the customer's behalf with a mandatory note.
- QUO-6 Acceptance creates the order atomically with a snapshot of the quoted prices.

### 4.5 Orders (ORD)
- ORD-1 Statuses: `confirmed → in_production → quality_check → ready_for_dispatch → dispatched → delivered → completed`, plus `on_hold` (resumes to the previous status) and `cancelled` (admin only).
- ORD-2 **Production gate**: an order can enter `in_production` only when (a) every item that needs artwork has an approved proof, and (b) payment is authorized. Enforced in the database.
- ORD-3 Every status change and every important event (artwork decision, payment recorded/verified/authorized, shipment update) is written to the order timeline with actor and time. The timeline is customer-visible and contains only customer-safe text.
- ORD-4 Order prices are immutable after creation.
- ORD-5 Staff can add internal notes that customers never see.

### 4.6 Artwork and proofs (ART)
- ART-1 Files upload directly from the browser to private storage (resumable for large files), then are registered as an **artwork version**.
- ART-2 Versions are append-only and numbered 1, 2, 3…; files are never overwritten or deleted by app users.
- ART-3 Customers upload *customer files*; staff upload *proofs*. Only the **latest proof** can be approved.
- ART-4 Each decision (approved / changes requested + comment) is stored against the exact version.
- ART-5 A new version on an order item resets that item's approval. Artwork is locked once production starts.

### 4.7 Payments (PAY)
- PAY-1 MVP records payments; it does not process cards. Methods: bank transfer, cash, cheque, card, online gateway (future), other.
- PAY-2 Customers can report a payment and attach proof; it starts as *pending verification*.
- PAY-3 Admins verify or reject payments, and can record payments directly.
- PAY-4 Admins **authorize payment** for production on one of three bases: required deposit received (verified total ≥ deposit), paid in full, or approved credit terms (account flag set by admin, note required). Authorization can be revoked before production.

### 4.8 Production, QC and delivery (PRD / QC / DEL)
- PRD-1 Staff create production job cards per order item: route (in-house/partner), partner, instructions, quantity, planned dates, assignee.
- PRD-2 A job can only start when its order is `in_production`; on start, the approved artwork version is pinned to the job card.
- PRD-3 Job cards are printable.
- QC-1 QC records (pass / fail / rework, checklist, quantities inspected/rejected, notes, photos) are append-only and attached to a completed job.
- QC-2 An order can be marked ready for dispatch only when every order item has a completed job whose latest QC result is *pass*.
- DEL-1 Shipments: method, carrier, tracking reference/URL, dispatched/delivered times, receiver name, proof of delivery.
- DEL-2 Order moves to dispatched/delivered only when shipment records support it.

### 4.9 Reorder (REO)
- REO-1 From a delivered/completed order the customer can reorder. This creates a new **reorder enquiry** with the previous items, specifications and approved artwork references — **without prices**. An admin re-quotes it.

### 4.10 Admin dashboard (ADM)
- ADM-1 Work queues: new enquiries, drafts to issue, orders awaiting approval/payment, payments to verify, jobs in progress, QC pending, ready to dispatch.
- ADM-2 Catalogue management, customer accounts, staff, production partners, audit log.

## 5. Business rules and where they are enforced

The database is the final authority for every rule below, so no screen, script, or future AI feature can bypass them.
Section numbers refer to `supabase/tests/shared/lifecycle.psql`.

| # | Rule | Enforcement | Test |
|---|---|---|---|
| BR-1 | Customers only access their own records | Row Level Security on every table and storage bucket, keyed on account membership | §2, §13 |
| BR-2 | Admins control quotations and final prices | Only admins can write `quotations`/`quotation_items`; orders copy prices at acceptance and are immutable | §5, §10 |
| BR-3 | Production jobs linked to customer orders | `production_jobs.order_id` + `order_item_id` NOT NULL with FK; item must belong to order | §12 |
| BR-4 | Artwork approvals preserve versions | `artwork_versions` and `artwork_approvals` are append-only; storage has no update/delete policies; approvals reference an exact version | §4, §8 |
| BR-5 | No production without approval and payment authorization | Order status trigger checks both gates; job cannot start unless order is `in_production` | §7, §11 |
| BR-6 | Every important status change recorded | `order_events` written by triggers on orders, payments, approvals, shipments | §11, §13 |
| BR-7 | Never expose internal costs or margins | Costs live only in admin-only tables (`quotation_item_costs`); customer-readable tables contain no cost columns | §5 |
| BR-8 | AI never invents or approves prices | No AI in MVP. Price columns are writable only by admins; any future AI service runs without admin rights and can only draft enquiries | design rule |
| BR-9 | Full history of important changes | `audit_log` row diffs on key tables (admin-only) + `order_events` | §13 |

## 6. Non-functional requirements

- **Mobile-first**: designed at 360 px width first; Lighthouse mobile performance ≥ 85 on catalogue and order pages; installable PWA.
- **Security**: RLS on every table; server-side validation (Zod) of every form; no service-role key in request paths; private storage buckets; secure cookies via `@supabase/ssr`.
- **Accessibility**: WCAG 2.1 AA target (labels, focus states, contrast, keyboard navigation).
- **Reliability**: every multi-step business operation (accept quote, approve proof, authorize payment, change status) is one database transaction.
- **Auditability**: actor + timestamp on all important changes.
- **Privacy**: collect only data needed to fulfil orders; customer data visible only to the customer account and staff.

## 7. Out of scope for the MVP

Online card/gateway payments, automated pricing or price calculators, AI features, partner portal, inventory/material stock, invoicing/accounting integration and tax engines, multi-language UI, SMS/WhatsApp notifications, customer self-service team invitations, partial-quantity shipment line items, native mobile apps. The schema leaves room for these.

## 8. Decisions needed from the business

See [08-open-questions.md](08-open-questions.md). Nothing there is guessed in the product; the app uses neutral placeholders until answered.
