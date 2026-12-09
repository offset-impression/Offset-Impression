# 03 — Database Schema

The schema is implemented as Supabase migrations in [`supabase/migrations/`](../supabase/migrations) and is verified by
[`supabase/tests/shared/lifecycle.psql`](../supabase/tests/shared/lifecycle.psql)
(150 checks covering the whole order lifecycle and the website; run on the local Supabase stack with `npm run db:test`,
or on plain PostgreSQL with `npm run db:test:pg`).
The SQL is the source of truth; this page explains it.

| Migration | Contents |
|---|---|
| `…0100_foundation.sql` | enums, helpers, document numbering, profiles, staff, customer accounts & members, addresses, catalogue |
| `…0200_sales.sql` | partners, enquiries, artworks & versions, quotations, internal costs, orders, order items, approvals, order timeline, internal notes, sales RPCs |
| `…0300_fulfilment.sql` | payments & authorization, production jobs, QC, shipments, order status machine |
| `…0400_audit_notifications.sql` | audit log, notifications, privilege tightening |
| `…0500_storage.sql` | storage buckets and path-scoped policies |
| `…20261209000100_website.sql` | public website: contact details, visitor quote requests, their file bucket |

## 1. Entity relationship overview

```mermaid
erDiagram
  auth_users ||--|| profiles : has
  auth_users ||--o| staff_members : "may be"
  auth_users ||--o{ customer_members : "belongs to"
  customer_accounts ||--o{ customer_members : has
  customer_accounts ||--o{ addresses : has
  service_categories ||--o{ products : contains

  customer_accounts ||--o{ enquiries : submits
  products ||--o{ enquiries : "asked about"
  enquiries ||--o{ artworks : "reference files"
  artworks ||--o{ artwork_versions : "v1, v2, ..."

  customer_accounts ||--o{ quotations : receives
  enquiries ||--o{ quotations : "answered by"
  quotations ||--o| quotations : "revision supersedes"
  quotations ||--o{ quotation_items : lines
  quotation_items ||--o| quotation_item_costs : "ADMIN ONLY"

  quotations ||--o| orders : "accepted into"
  orders ||--o{ order_items : lines
  order_items ||--o| artworks : "proof slot"
  artwork_versions ||--o{ artwork_approvals : decisions
  order_items ||--o| artwork_versions : "approved version"
  orders ||--o{ order_events : timeline
  orders ||--o{ payments : has
  orders ||--o{ production_jobs : "job cards (STAFF)"
  order_items ||--o{ production_jobs : produces
  production_partners ||--o{ production_jobs : "may run"
  production_jobs ||--o{ quality_checks : "QC (STAFF)"
  orders ||--o{ shipments : delivered_by
  orders ||--o{ enquiries : "reordered as"
```

## 2. Tables

Legend for **Who can read**: 🌐 public · 👤 account members · 🛠 all staff · 🔑 admins only.

### Identity & accounts
| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `profiles` | Name/phone per auth user (auto-created on sign-up) | self, 🛠 | self |
| `staff_members` | Staff role (`admin`, `production`), active flag | self, 🔑 | 🔑 |
| `customer_accounts` | Individual or business customer; `credit_terms_approved`, `is_active` are admin-controlled | 👤 🛠 | owner (non-admin fields), 🔑; create via `create_customer_account()` |
| `customer_members` | User ↔ account with role `owner` / `approver` / `member` | 👤 🛠 | 🔑 |
| `addresses` | Delivery addresses per account | 👤 🛠 | 👤 |

### Catalogue
| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `service_categories` | The six service lines | 🌐 (active) 🛠 | 🔑 |
| `products` | Product pages + `enquiry_form` JSON definition | 🌐 (active, in active category) 🛠 | 🔑 |

### Sales
| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `enquiries` | Product enquiry / custom request / reorder. `ENQ-YYYY-#####`. Stores answers in `specifications` and the server-copied `form_snapshot` | 👤 🛠 | 👤 insert (product/custom); 🛠; reorder via RPC |
| `artworks` | A file slot on an enquiry or on an order item (one per item requiring artwork) | 👤 🛠 | 👤 (enquiry slots) 🛠 |
| `artwork_versions` | Immutable numbered files; `kind` = `customer_upload` / `proof`; size & MIME taken from storage | 👤 🛠 | 👤 (`customer_upload`) 🛠; **no update/delete for anyone** |
| `quotations` | `QT-YYYY-#####` + `revision`; status machine; totals derived | 👤 (not drafts) 🛠 | 🔑 (accept/decline via RPC) |
| `quotation_items` | Lines; `line_total` generated | 👤 (not drafts) 🛠 | 🔑, drafts only |
| `quotation_item_costs` | **Internal costs**, route, partner | 🔑 | 🔑 |
| `orders` | `ORD-YYYY-#####`; price snapshot; status; production gates | 👤 🛠 | 🛠 non-workflow fields; workflow via RPC; created by `accept_quotation()` |
| `order_items` | Line snapshot + `approved_artwork_version_id` | 👤 🛠 | RPC only |
| `artwork_approvals` | Decision against an exact version (append-only) | 👤 🛠 | `decide_artwork()` only |
| `order_events` | Customer-visible timeline (append-only) | 👤 🛠 | triggers/RPCs; 🛠 may post `note` events |
| `internal_notes` | Staff-only notes on any entity (append-only) | 🛠 | 🛠 |
| `production_partners` | Approved external producers | 🛠 | 🔑 |

### Fulfilment
| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `payments` | Payment records; customers report (pending; bank transfer, cash, cheque or other only), admins verify/reject/refund; card and gateway payments only by admins or a verified webhook; amounts immutable | 👤 🛠 | 👤 insert pending; 🔑 |
| `production_jobs` | Job cards `JOB-YYYY-#####`; route/partner; pinned artwork version | 🛠 | 🛠 |
| `quality_checks` | QC results (append-only; notes required unless pass) | 🛠 | 🛠 insert |
| `quality_check_photos` | QC photo paths | 🛠 | 🛠 insert |
| `shipments` | Dispatch & delivery records | 👤 🛠 | 🛠 |

### Cross-cutting
| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `audit_log` | Before/after JSON of every change to key tables | 🔑 | triggers only |
| `notifications` | In-app notifications (from Milestone 10) | self | system; self may set `read_at` only |
| `document_counters` | Per-prefix, per-year number sequence | — | system |

### Website
| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `site_settings` | One row of public contact details (phone, WhatsApp, email, address, hours); all empty until the business enters them | 🌐 | 🔑 (audited) |
| `payment_settings` | One row of bank-transfer details and instructions shown to signed-in customers on their orders (migration 10); empty until the business enters them | signed in | 🔑 (audited) |
| `quote_requests` | Quote requests from website visitors **without an account**. `QR-YYYY-#####`. Answers stored under their question labels. Staff follow up and may link a proper enquiry (`converted_enquiry_id`) | 🛠 | visitors only via `submit_quote_request()`; 🛠 may change `status` and `converted_enquiry_id` only (audited) |

## 3. Workflow functions (RPC)

| Function | Caller | Effect |
|---|---|---|
| `create_customer_account(type, display_name, …)` | signed-in user | account + owner membership |
| `accept_quotation(quotation_id, delivery_address_id?, po_ref?, note?)` | owner/approver; admin with note | creates order, items, artwork slots, timeline event; closes enquiry |
| `decline_quotation(quotation_id, reason?)` | owner/approver; admin | |
| `decide_artwork(version_id, 'approved' \| 'changes_requested', comment?, on_behalf?)` | owner/approver; admin on behalf with note | latest proof only; updates artwork gate |
| `authorize_order_payment(order_id, basis, note?)` | admin | `deposit_received` / `paid_in_full` checked against verified payments; `credit_terms` needs account flag + note |
| `revoke_payment_authorization(order_id, reason)` | admin | before production only |
| `transition_order_status(order_id, to, note?)` | staff; cancel = admin; note required for hold/cancel | validated by status machine + gates |
| `cancel_enquiry(enquiry_id)` | account member | while submitted / under review |
| `create_reorder_enquiry(order_id, notes?)` | account member | from delivered/completed order; no prices |
| `submit_quote_request(type, quantity, name, phone, …)` | anyone (anon or signed in) | validates type (active category or `other`), answers (plain text), date; throttles 5/hour per phone and 30/minute overall; returns id + number only |

Database-enforced rules (summary): production gate; QC-before-dispatch gate; shipment-backed dispatch/delivery;
quotation lock after issue; order and line price immutability; append-only versions/approvals/QC/timeline/audit;
artwork locked once production starts; new version resets approval; jobs bound to their order; payments' account
derived from the order.

## 4. Storage

| Bucket | Public | Path | Read | Upload |
|---|---|---|---|---|
| `catalogue` | yes | `{product_id}/{file}` | everyone | 🔑 |
| `artwork` | no | `{account_id}/{artwork_id}/{uuid}-{name}` | 👤 🛠 | 👤 into own artwork slots, 🛠; 50 MB (placeholder, Q8) |
| `payment-proofs` | no | `{account_id}/{order_id}/{uuid}-{name}` | 👤 🛠 | 👤 own orders, 🔑; PDF/JPEG/PNG/WebP, 10 MB |
| `delivery-proofs` | no | `{account_id}/{shipment_id}/{uuid}-{name}` | 👤 🛠 | 🛠 |
| `qc-photos` | no | `{production_job_id}/{uuid}-{name}` | 🛠 | 🛠 |
| `quote-request-files` | no | `{quote_request_id}/{uuid}-{name}` | 🛠 | anyone, into a request created in the last 30 minutes, max 3 files, artwork extensions only, 25 MB (placeholder, Q8) |

No update/delete policies on private buckets. Size limits and accepted MIME types are set once the business confirms them.

## 5. Enquiry form definition (`products.enquiry_form`)

A JSON array of fields. The same definition drives the form renderer and the server-side Zod validator.

```json
[
  { "key": "quantity",    "label": "Quantity required", "type": "number",   "required": true, "min": 1 },
  { "key": "size",        "label": "Finished size",     "type": "dimensions", "unit_options": ["mm", "cm", "in"] },
  { "key": "stock",       "label": "Material",          "type": "select",   "options": ["<supplied by business>"] },
  { "key": "description", "label": "Describe what you need", "type": "textarea", "required": true, "max_length": 2000 },
  { "key": "required_by", "label": "Date you need it by",    "type": "date" }
]
```

| Property | Applies to | Meaning |
|---|---|---|
| `key` | all | `^[a-z][a-z0-9_]{0,39}$`, unique within the form |
| `label`, `help` | all | shown to the customer |
| `type` | all | `text`, `textarea`, `number`, `select`, `multiselect`, `dimensions` (`{width, height, depth?, unit}`), `date`, `boolean` |
| `required` | all | default `false` |
| `min`, `max`, `step` | number | numeric bounds |
| `max_length` | text, textarea | default 200 / 2000 |
| `options` | select, multiselect | allowed values |
| `unit_options` | dimensions | allowed units |

The definition is validated when an admin saves a product: first by the app (`src/features/catalogue/form-definition.ts`), then by the database (`products_enquiry_form_valid` check using `public._valid_enquiry_form`, migration 8). It is copied to `enquiries.form_snapshot` on submission. Extra properties used by the builder: `depth` (dimensions: also ask for depth). Allowed units: mm, cm, in, ft, m. At most 30 questions and 50 options per question.

Product pictures (`products.image_paths`): at most 8, each stored as `{product_id}/{file}` in the public `catalogue` bucket (JPEG, PNG or WebP, 5 MB each).

## 6. Conventions for future migrations

1. `enable row level security` on every new table, with explicit policies.
2. `revoke all on <table> from anon` unless the table is public catalogue data (Supabase grants it by default).
3. Customer-readable tables contain only customer-safe columns (AD-3).
4. `SECURITY DEFINER` functions: `set search_path = ''`, check `auth.uid()`-based permissions first, return "not found" rather than "forbidden" for other customers' records.
5. Revoke `execute` from `public, anon, authenticated` on internal functions.
6. Add a section to the database tests for every new rule.
