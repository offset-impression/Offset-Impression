# 02 — Architecture

## 1. System overview

```
 Mobile / desktop browser (PWA)
        │  HTTPS
        ▼
 ┌──────────────────────────── Vercel ────────────────────────────┐
 │ Next.js (App Router, TypeScript)                                │
 │  • Server Components  → reads (RLS-scoped Supabase client)       │
 │  • Server Actions     → writes (Zod validation → Supabase/RPC)   │
 │  • Middleware         → session refresh + route protection       │
 │  • Route Handlers     → future webhooks (payments, email)        │
 └───────────────┬─────────────────────────────────┬──────────────┘
                 │ user JWT (cookie)               │ direct upload (signed / resumable)
                 ▼                                 ▼
 ┌──────────────────────────── Supabase ──────────────────────────┐
 │ Auth  │  PostgreSQL (RLS, triggers, RPC functions) │  Storage   │
 └────────────────────────────────────────────────────────────────┘
```

One deployable Next.js app and one Supabase project per environment (local, staging, production).

## 2. Architecture decisions

Each decision states what was chosen and why. Revisit any of these with a short written decision note in `docs/decisions/`.

**AD-1 — Single Next.js app for customers and admins.**
Customer PWA under `/`, `/account/**`; admin dashboard under `/admin/**`. One codebase, shared types and validation, one deployment. Splitting into two apps adds work without benefit at MVP scale.

**AD-2 — The database is the security boundary (RLS everywhere).**
Every table has Row Level Security enabled. Customers access rows only through membership of a customer account; staff access depends on role. The Next.js guards (`requireUser`, `requireStaff`, `requireAdmin`) give friendly redirects and are a second layer, not the security boundary. A bug in a page cannot leak another customer's data.

**AD-3 — Customer-safe tables rule.**
RLS filters rows, not columns. So any table a customer can read contains **only** customer-safe columns. Internal costs, partner identities, internal notes, QC records and audit data live in separate staff-only or admin-only tables (`quotation_item_costs`, `production_partners`, `production_jobs`, `internal_notes`, `quality_checks`, `audit_log`). This makes "never expose costs/margins" structural rather than something each query must remember.

**AD-4 — Business invariants in the database (triggers + RPC functions).**
The production gate, order status machine, quotation lock after issue, price immutability, append-only artwork versions and approvals, and the order timeline are enforced by PostgreSQL triggers and `SECURITY DEFINER` functions. Multi-step operations run as one transaction:

| RPC | Who | Does |
|---|---|---|
| `create_customer_account` | signed-in user | creates account + owner membership |
| `accept_quotation` / `decline_quotation` | account owner/approver (admin on behalf, with note) | accept → creates order, items, artwork slots, timeline event |
| `decide_artwork` | account owner/approver (admin on behalf, with note) | records approval/changes against exact version; updates gate |
| `authorize_order_payment` / `revoke_payment_authorization` | admin | checks verified payments / credit terms; sets gate |
| `transition_order_status` | staff (cancel: admin) | validated status change + timeline event |
| `create_reorder_enquiry` | account member | new enquiry from previous order, without prices |
| `cancel_enquiry` | account member | cancels an open enquiry |

Status columns that drive the workflow (`orders.status`, gate fields, quotation acceptance) can only be changed through these functions; direct updates are rejected.

**AD-5 — Prices are snapshots.**
Quotation line prices are entered by an admin. Acceptance copies them into the order. Line totals are generated columns and quotation totals are recalculated by the database, so totals cannot disagree with lines. Reorders never copy prices.

**AD-6 — No secret (service-role) key in request paths.**
All user requests use the user's own JWT, so RLS always applies. The secret key (`SUPABASE_SECRET_KEY`) is not used by the running app (staff are added by email after they sign up, through RLS-checked writes). If a future feature needs it, it lives only in `src/lib/supabase/admin.ts`, which cannot be imported by client code (`server-only`).

*Exception — signed webhooks.* A webhook from another service has no user session. The WhatsApp chatbot webhook (`src/app/api/whatsapp/webhook`) uses the secret key, only after checking Meta's `X-Hub-Signature-256` signature with the app secret. It writes only its own tables (`whatsapp_conversations`, `whatsapp_messages`), stores leads through `submit_quote_request()` like the website form, and copies the customer's photos into that request's folder.

*Exception — anonymous counters.* `src/app/api/track/whatsapp` records a tap on a WhatsApp button of the public website. It writes one row (page path and country only, nothing about the person) to `whatsapp_clicks`, which nobody but staff can read, and only when the tapped number is the company's own.

**AD-7 — Direct-to-storage uploads, then registration.**
Artwork files can be large. The browser uploads straight to Supabase Storage (resumable/TUS for large files) into a path the storage policies allow (`{account_id}/{artwork_id}/{uuid}-{filename}`). A server action then registers the version; the database checks that the object really exists and takes size and MIME type from the stored object rather than trusting the client. No update/delete storage policies exist for private buckets, so files are never replaced.

**AD-8 — Data-driven enquiry forms.**
Each product stores its enquiry form as a JSON field list (`text`, `textarea`, `number`, `select`, `multiselect`, `dimensions`, `date`, `boolean`, with `required`, `options`, `min`, `max`, `unit`). One renderer builds the form; one function builds a Zod schema from the same definition for server validation. Admins can update forms without a deployment, and the definition is snapshotted on each enquiry.

**AD-9 — Money.**
`numeric(14,2)` amounts (`numeric(14,4)` unit prices) with an ISO-4217 currency code on quotations, orders and payments. No floating point. Currency and tax treatment are business decisions (see open questions); the schema does not assume either.

**AD-10 — Payments recorded, not processed (MVP).**
Payments are records with verification by an admin. A payment gateway can be added later as a route handler webhook that inserts verified payments; the authorization rules do not change.

**AD-11 — PWA scope.**
Web app manifest, icons, and a service worker that caches the app shell and static assets. No offline writes: quotes, approvals and payments always need a live connection, which avoids conflicting offline edits.

**AD-12 — Human-readable document numbers.**
`ENQ-2026-00001`, `QT-…`, `ORD-…`, `JOB-…` from a per-prefix, per-year counter, assigned by the database (safe under concurrency). Quotation revisions keep their number and increment `revision`.

**AD-13 — Audit.**
Two layers: `order_events` (customer-visible timeline, curated messages) and `audit_log` (full before/after row data for key tables, admin-only).

## 3. Security model

| Concern | Approach |
|---|---|
| Authentication | Supabase Auth; sessions in HTTP-only cookies via `@supabase/ssr`; `src/proxy.ts` refreshes the session on each request |
| Authorization | RLS + helper functions `is_staff()`, `is_admin()`, `is_account_member(id)`, `is_account_approver(id)` |
| Privilege escalation | Staff roles live in `staff_members`, writable only by admins; admin-controlled account fields (`credit_terms_approved`, `is_active`) are guarded by trigger |
| Input validation | Zod schemas in `src/features/*/schemas.ts` used by forms and server actions; database CHECK constraints as backstop (lengths, formats, non-negative amounts) |
| Files | Private buckets, path-scoped policies, no overwrite/delete; size/MIME taken from storage metadata |
| Anonymous access | `anon` role can only read active catalogue rows and public catalogue images |
| Secrets | Only `NEXT_PUBLIC_SUPABASE_URL` and the publishable/anon key reach the browser |
| Hardening checks | Supabase security advisors and `/security-review` at every milestone exit |

## 4. Status machines

### Quotation
`draft → issued → accepted | declined | expired | withdrawn | superseded`
Drafts are editable and deletable by admins. Issue requires ≥ 1 line, a validity date not in the past, and deposit ≤ total. `accepted`/`declined` only via RPC.

### Order
```
confirmed ──► in_production ──► quality_check ──► ready_for_dispatch ──► dispatched ──► delivered ──► completed
    │   ▲            │   ▲              │                  │
    │   └── gate ──┘ │   └── rework ───┘                  │
    └── on_hold (resumes to previous status) / cancelled (admin; any status before dispatch)
```
| Into | Requires |
|---|---|
| `in_production` | artwork approved for all items needing artwork **and** payment authorized (checked again when resuming from hold) |
| `quality_check` | ≥ 1 job; all non-cancelled jobs completed |
| `ready_for_dispatch` | every order item has a completed job whose latest QC result is `pass` |
| `dispatched` | a shipment dispatched / in transit / delivered |
| `delivered` | a delivered shipment and none still in transit |
| `cancelled` | admin, note required |

### Production job
`planned → in_progress → completed`, with `on_hold`, `cancelled`, and `completed → in_progress` for rework. Start requires order `in_production`; the approved artwork version is pinned on start.

### Shipment
`preparing → dispatched → in_transit → delivered`, with `failed` (→ dispatched for retry) and `returned`.

## 5. Testing strategy

| Layer | Tool | What |
|---|---|---|
| Database | pgTAP via `supabase test db` (same tests also run on plain PostgreSQL) | RLS isolation, status machine, gates, immutability, RPCs |
| Unit | Vitest | Zod schemas, form-definition → Zod builder, formatting helpers |
| Integration | Vitest + local Supabase | server actions against a real local database |
| End-to-end | Playwright (mobile viewport) | full workflow: enquiry → quote → accept → proof → payment → production → QC → delivery → reorder |
| Security | Supabase advisors, dependency audit, `/security-review` | at each milestone exit |

A milestone is complete only when its tests pass in CI.
