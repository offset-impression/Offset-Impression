# Offset Impression 360 — Phase 1 Plan

**Status:** Draft for owner approval · **Date:** 8 December 2026 · **No code has been written.**

Guiding rule for every section: *minimal design, maximum clarity, powerful functionality.* Where this plan says "Release 2" or "Later", that feature stays out of the interface until it is built.

---

## 0. Environment inspection (what I found)

| Item | Finding | What it means |
|---|---|---|
| Project folder | Empty. No existing code, no git repository. | We start fresh. Nothing to migrate. |
| Node.js / npm | v22 / v10 installed | Suitable for the current Next.js. |
| Supabase CLI, Vercel CLI | Not installed here | I'll install them as project dev-tools in Phase 2. You will never need to type commands. |
| Your Supabase / Vercel accounts | Not connected to this session | In Phase 2 I'll guide you to create the project and paste keys into a secure settings screen — **never into chat**. |
| Hosting this session | Temporary cloud container | Work must be saved to a GitHub repository. You'll need a GitHub account (free) — I'll guide you. |

---

## 1. Recommended architecture

One application, three areas, one database.

```
                    offsetimpression.com  (Vercel)
 ┌───────────────────────────────────────────────────────────────┐
 │  Next.js app                                                  │
 │   ├─ Public website      /            (fast, pre-rendered)    │
 │   ├─ Customer portal     /account     (login required)        │
 │   └─ Staff dashboard     /admin       (staff login + roles)   │
 │                                                               │
 │  Server-only layer: validation, permission checks, PDFs,      │
 │  emails, AI calls, payment webhooks (secret keys live here)   │
 └───────────────┬───────────────────────────────┬───────────────┘
                 │                               │
     Supabase (Postgres + Auth + Storage)   Resend (email)
     Row Level Security on every table      AI provider (Release 2)
                                            Payment gateway (later)
```

**Why this shape (in plain English):**
- **One app instead of three** — one login system, one deployment, one place to fix things. Cheaper and simpler to run.
- **Two locks on every door.** The server checks permissions *and* the database itself refuses to hand data to the wrong person (Row Level Security). If one lock has a bug, the other still holds.
- **Products are content, not code.** The catalogue lives in the database and is edited from `/admin/products`, so you never need a developer to change a product.
- **AI and payment gateways are plug-ins**, not foundations. If either is switched off, the business still runs.

**Key libraries** (all mainstream, actively maintained): Next.js (App Router) + React + TypeScript, Tailwind CSS, `@supabase/ssr` for login sessions, Zod for form validation, React Hook Form, `@react-pdf/renderer` for quotation/invoice PDFs, Resend + React Email for emails, shadcn/ui-style components (copied into our code, restyled to our design — no heavy UI framework).

---

## 2. Project folder structure

```
offset-impression-360/
├─ app/
│  ├─ (site)/                    Public website
│  │  ├─ page.tsx                Home
│  │  ├─ products/               Catalogue, /products/[category]/[product]
│  │  ├─ about/  capabilities/  industries/  process/  bulk-orders/
│  │  ├─ quote/                  Request a quote (+ /quote/thank-you)
│  │  ├─ contact/  privacy/  terms/
│  ├─ (auth)/                    login, register, forgot/reset password
│  ├─ account/                   Customer portal
│  │  ├─ page.tsx                Overview
│  │  ├─ orders/ quotations/ invoices/ files/ profile/ support/
│  ├─ admin/                     Staff dashboard
│  │  ├─ page.tsx                Overview
│  │  ├─ customers/ enquiries/ quotations/ orders/ production/
│  │  ├─ finance/ products/ marketing/ settings/
│  ├─ api/                       Webhooks only (payments, email events)
│  ├─ sitemap.ts  robots.ts
├─ components/
│  ├─ ui/                        Buttons, inputs, tables, badges, dialogs
│  ├─ site/  portal/  admin/     Area-specific building blocks
├─ lib/
│  ├─ supabase/                  Browser / server / admin clients
│  ├─ auth/                      Session + permission helpers
│  ├─ validation/                Zod schemas (shared by forms & server)
│  ├─ pdf/  email/  ai/  payments/
│  ├─ money.ts  documents.ts     Currency maths, document numbering
├─ supabase/
│  ├─ migrations/                Versioned database changes
│  ├─ seed.sql                   Clearly-labelled DEMO data (dev only)
│  └─ tests/                     Permission / data-isolation tests
├─ tests/e2e/                    Browser tests (Playwright)
├─ docs/                         This plan, setup guides, task tracker
└─ .env.example                  Variable NAMES only, never values
```

---

## 3. Database schema

Conventions: every table has `id (uuid)`, `created_at`, `updated_at`, `created_by`. Money is `numeric(14,2)` **plus** a `currency` code (`PKR` default) — never floating-point. Document numbers are unique and human-readable, e.g. `OI-ENQ-26-0001`, `OI-Q-26-0001`, `OI-ORD-26-0001`, `OI-INV-26-0001`, generated safely by the database.

### People & access
| Table | Purpose / key fields |
|---|---|
| `profiles` | One per login. `full_name, phone, kind (customer/staff), customer_id, is_active` |
| `roles` | `owner, sales, production, accounts` (editable) |
| `permissions` | Fixed list of capabilities, e.g. `quotes.create`, `payments.verify`, `finance.view` |
| `role_permissions` | Which role has which permission — owner can change this |
| `staff_roles` | Which staff member has which role(s) |

### Customers
| Table | Purpose |
|---|---|
| `customers` | Company or individual account: `name, company_name, email, phone, whatsapp, city, country, status, assigned_to` |
| `addresses` | `customer_id, label, line1, city, region, postal_code, country_code` (international-ready) |
| `customer_notes` | **Staff only.** Contact history, internal notes, follow-up date |

### Catalogue
| Table | Purpose |
|---|---|
| `product_categories` | `name, slug, description, sort_order, is_visible` |
| `products` | `name, slug, category_id, summary, description, sourcing (in_house / partner), materials[], dimensions, printing_options[], finishing_options[], customization, min_quantity (nullable), approved_price (nullable), is_visible, seo_title, seo_description` |
| `product_images` | `product_id, storage_path, alt_text, sort_order, is_placeholder` |

`sourcing` drives honest wording on the website: in-house items say "Produced at our facility"; partner items say "Arranged through our production partners". The site will never show "manufactured by us" for a `partner` product.

### Sales flow
| Table | Purpose |
|---|---|
| `enquiries` | Reference no., contact details, `category, specs (structured JSON per category), quantity, deadline, delivery_city, status, assigned_to, source (web/whatsapp/walk-in)` |
| `enquiry_notes` | **Staff only** internal notes |
| `attachments` | Files linked to enquiry / order / payment; `storage_path, mime, size, visibility (customer / internal)` |
| `quotations` | Number, customer, enquiry, `status (draft/pending_approval/sent/accepted/rejected/expired), currency, subtotal, discount, tax, total, valid_until, terms, approved_by` |
| `quotation_items` | `product_id (nullable), description, specs, quantity, unit_price, line_total` |
| `orders` | Number, customer, quotation, `status, expected_delivery, delivery_address_id` |
| `order_items` | Copied from accepted quotation (frozen record) |
| `order_status_history` | `order_id, from_status, to_status, customer_message, changed_by, changed_at` — permanent log |
| `order_internal_notes` | **Staff only** |
| `production_tasks` | Release 2: `order_id, stage, assigned_to, due_date, done_at` |

### Money
| Table | Purpose |
|---|---|
| `invoices` | Number, customer, order, `type (advance/final/full), currency, total, due_date, status` |
| `invoice_items` | Lines |
| `payments` | `invoice_id, amount, currency, method (bank_transfer/cash/cheque/gateway), status (submitted/confirmed/rejected), receipt_attachment_id, gateway_reference, verified_by, verified_at` |
| `expenses` | Release 2: `category, amount, supplier_id, order_id, date, receipt` |
| *view* `customer_balances` | Calculated: invoiced − confirmed payments. Never typed in by hand. |

### Suppliers (Release 2)
`suppliers`, `supplier_quotations` (`supplier_id, product/order, cost, currency, valid_until, attachment`).

### Everything else
| Table | Purpose |
|---|---|
| `customer_files` | Approved artwork/proofs made available to the customer |
| `support_requests` | Customer message + staff reply thread |
| `notifications` | In-app alerts for staff and customers |
| `marketing_content` | Release 2: `channel, title, body, status (draft/approved), approved_by` |
| `activity_log` | Who did what, when (append-only; nobody can edit or delete) |
| `company_settings` | Business name, address, bank details, WhatsApp number, tax rate, document terms |

**Deliberately left out for now:** multi-warehouse inventory, machine scheduling, multi-language content tables, exchange-rate tables. The `currency` and `country_code` fields keep the door open.

---

## 4. Authentication & permissions

**Logins (Supabase Auth):** email + password, email verification, password reset. Optional later: login with a one-time email link, Google sign-in. Staff accounts are **invited by the owner** only — nobody can register themselves as staff.

**Proposed roles (draft — awaiting your approval):**

| Capability | Owner | Sales | Production | Accounts |
|---|:-:|:-:|:-:|:-:|
| Customers & enquiries | ✔ | ✔ | — | view |
| Create / send quotations | ✔ | ✔ | — | — |
| Approve discounts / high-value quotes | ✔ | — | — | — |
| Orders: view | ✔ | ✔ | assigned only | ✔ |
| Update production status | ✔ | — | ✔ | — |
| Artwork files | ✔ | ✔ | ✔ | — |
| Invoices & record payments | ✔ | — | — | ✔ |
| **Confirm** payments | ✔ | — | — | ✔ |
| Supplier costs & profit | ✔ | — | — | ✔ |
| Products & website content | ✔ | ✔ | — | — |
| Staff, roles, settings | ✔ | — | — | — |

The owner can tick/untick these in **Settings → Roles** without a developer.

**How it is enforced:**
1. Pages and menus hide what a role can't use (convenience).
2. Every server action re-checks the permission (security).
3. Database Row Level Security: customers can only read rows where `customer_id` matches their own; staff rows require the matching permission. Internal notes live in **separate staff-only tables**, so they can never leak through a customer screen by accident.
4. Automated tests try to read another customer's data and must fail.

---

## 5. Website sitemap

**Main navigation (5 items):** Home · Products · About · Contact · **Request a Quote** (button)

```
/                               Home
/products                       Catalogue (category tiles)
/products/garment-branding      Category
/products/garment-branding/hang-tags      Product page
/products/packaging
/products/packaging/perfume-boxes
/products/other-printing
/about                          Story, experience (your real facts only)
/capabilities                   What we produce in-house vs. via partners
/industries                     Apparel, perfume & cosmetics, pharma, FMCG…
/process                        Enquiry → quote → artwork → production → delivery
/bulk-orders                    For manufacturers & repeat buyers
/quote                          Request a quote  → /quote/thank-you
/contact                        Map, address, phone, WhatsApp, hours
/privacy   /terms
/login   /register
```

Capabilities, Industries, Process and Bulk Orders are reached from the homepage, footer and product pages — not the top menu — to keep navigation to five items.

**Homepage sections (each with one job):**
1. **Hero** — one sentence of who we are, one button (Request a quote), one secondary (WhatsApp).
2. **What we make** — 3 category tiles (Garment branding · Packaging · Other printing).
3. **Featured products** — 4–6 items.
4. **Experience** — ~30 years, short statement, link to About. (Numbers only if you confirm them.)
5. **How it works** — 4 steps.
6. **Selected work** — portfolio grid (placeholders until real photos).
7. **Closing call to action** + footer (address, WhatsApp, email, links).

**Future:** city pages like `/printing-packaging/lahore` from one template, added when Stage 2 begins.

**WhatsApp:** a floating button + buttons on product pages that open WhatsApp with a pre-filled message, e.g. *"Hi, I'm interested in Hang Tags (ref: website)."* No WhatsApp API needed for launch.

---

## 6. Customer portal workflow

**Portal menu:** Overview · My Orders · Quotations · Invoices & Payments · My Files · Profile (+ "Get help" link)

```
Visitor fills quote form ──► Enquiry OI-ENQ-26-0001 saved
   │                           ├─ email to customer (confirmation + reference)
   │                           └─ email/in-app alert to sales staff
   │
   ├─ Option to create account with same email (one click; not required to submit)
   ▼
Staff send quotation ──► customer sees it in "Quotations"
   │                       [Accept]  [Decline + reason]  [Download PDF]
   ▼  (Accept)
Order created ──► Advance invoice issued
   ▼
Customer pays by bank transfer → uploads receipt  → status "Submitted — awaiting verification"
   ▼  (Accounts confirms)
Order Confirmed → Artwork approval (customer approves proof in My Files)
   → Production Started → Quality Check → Ready for Dispatch
   → Dispatched → Delivered → Final invoice → paid → Completed
```

**Quote form (short, conditional):**
- Step 1 — *What do you need?* (Garment labels / Hang tags / Packaging box / Perfume / Pharma / Other)
- Step 2 — *Details* — only the relevant fields. Box → L×W×H, material, print colours, finish. Label → size, woven/printed, quantity. Plus quantity, deadline, artwork upload (optional).
- Step 3 — *Your details* — name, company, phone/WhatsApp, email, city (country defaults to Pakistan).

Required fields are kept to the minimum; "I'm not sure" is allowed for specs so customers aren't blocked.

**Tracker:** a simple horizontal/vertical step line showing customer-friendly stages only. Customers see the date and a short message per step; internal notes never appear.

---

## 7. Staff dashboard workflow

**Sidebar (Release 1):** Overview · Customers · Enquiries · Quotations · Orders · Finance · Products · Settings
*(Production, Marketing and Suppliers appear when Release 2 is built.)*

**Overview** = 6 plain number cards that are also links: New enquiries · Quotes awaiting reply · Active orders · Payments to verify · Payments this month · Outstanding total. Below: a short "Needs your attention" list. **No charts.**

**The 6 core actions, each ≤ 3 clicks:**

| Action | Path |
|---|---|
| Respond to enquiry | Enquiries → open → *Reply on WhatsApp / Email* or *Create quotation* |
| Create quotation | From enquiry (details pre-filled) → add lines & prices → *Send* (or *Send for approval* if discount/limit exceeded) |
| Convert to order | Accepted quotation → *Create order* (items copied automatically) |
| Update progress | Orders → open → *Move to next stage* + optional customer message |
| Generate invoice | Order → *Create advance / final invoice* |
| Record payment | Finance → Payments to verify → view receipt → *Confirm* / *Reject* (reason) |

Every list page: one search box, one status filter, a table, and actions on each row.

---

## 8. Payment strategy for Pakistan

**Research summary (verify again before signing anything):**
- **Stripe:** not available for Pakistan-registered merchants as of December 2026; no official announcement of support found. ❌ Not recommended.
- **Safepay** and **PayFast** — local aggregators that accept cards and wallets through one integration, reportedly SBP-regulated, with developer APIs. ✅ Best candidates for Release 2+.
- **JazzCash** and **Easypaisa** — wallet APIs; useful if many customers prefer wallets.
- **Raast / IBFT bank transfer** — instant, free for most customers; the most natural option for B2B buyers today.

**Release 1 (launch):** no gateway.
1. Invoice shows your bank details (+ Raast ID if you have one).
2. Customer uploads a receipt → payment status **Submitted** (not paid).
3. Accounts/Owner checks the bank statement → **Confirmed**. Only then does the balance change.
4. Staff can also record cash / cheque / transfer payments directly.
5. No card data ever touches our system.

**Later:** add Safepay *or* PayFast (after you complete their merchant onboarding — they will need your business documents). Payments confirm automatically only via a verified, signed webhook. International customers: start with bank wire (SWIFT) instructions; evaluate international options when Stage 3 begins.

---

## 9. AI integration strategy (Release 2)

**Principles:** optional; server-side only; never sends, publishes, issues or confirms anything; every output is a *draft* a person edits and approves; AI is never allowed to invent prices, costs, availability or dates.

**Where it appears (one small "Assist" panel, not a separate app):**
| Location | Buttons |
|---|---|
| Enquiry page | *Summarise* · *What's missing?* · *Draft WhatsApp reply* · *Draft email* |
| Quotation editor | *Organise requirements* · *Flag missing prices/costs* — totals are calculated by normal code from prices staff entered, not by AI |
| Marketing (one workspace) | Caption · Post · Reel script · Content ideas · SEO description · Monthly calendar → save as draft → approve |
| Overview | Weekly digest: inactive leads, popular products, follow-up suggestions |

**How "no invented prices" is enforced technically:** the AI is given only verified data from the database, prices are never taken from AI output, and any number in a draft that isn't in our data is flagged.

**Provider:** I recommend Anthropic's Claude API (strong at careful, instruction-following drafting). Final model choice and cost estimate at Phase 6. Expected cost is low (likely a few US dollars/month at small-business volume) and capped with a monthly limit.

---

## 10. Minimal visual design system

**Concept: "Ink & Paper"** — a printer's studio, expressed through editorial typography, paper tones and one warm copper accent.

| Token | Value | Use |
|---|---|---|
| Paper | `#F4F0E8` | Main background |
| Paper-2 | `#EAE4D8` | Cards, alternate sections |
| Ink | `#161513` | Text, dark sections |
| Graphite | `#5B5750` | Secondary text |
| Rule | `#D6CFC2` | Lines and borders |
| Copper | `#B4532A` | Accent — buttons, links, focus. Used sparingly |
| Status | muted green / amber / red | Dashboard badges only |

**Typography (free, fast, self-hosted):**
- Headlines: **Inter Tight** — large, tight, Swiss-editorial.
- Editorial accents: **Instrument Serif** (italic) — one word or phrase per heading at most.
- Body & dashboard: **Inter**. Reference numbers: a monospace (e.g. **JetBrains Mono**).

**Layout:** 12-column grid, wide margins, hairline rules (like printers' marks), images in tight, consistent ratios. A barely visible paper-grain texture on the public site only. Motion: gentle fade/slide on scroll, ≤ 250 ms, disabled for users who prefer reduced motion.

**Two personalities, one system:** the public site is editorial and spacious; the portal and dashboard use the same colours and fonts but are denser and quieter (white cards on paper, copper only for primary actions).

**Images:** grey placeholder blocks clearly labelled *"Photo placeholder — replace with real photo"*. No AI-generated factory or machinery images.

---

## 11. Development roadmap

Each phase ends with something you can open and review. Times are working estimates, assuming business information arrives on time.

| Phase | Delivers | You review | Est. |
|---|---|---|---|
| **1 Planning** | This document | Approve / change | now |
| **2 Foundation** | Project, design system page, Supabase connected, all Release-1 tables + security rules, login/registration, tests for data isolation | Design style page | 1 wk |
| **3 Public website** | All 12 pages, catalogue from database, quote form, WhatsApp, SEO, sitemap | Preview link on Vercel | 1–2 wk |
| **4 Customer portal** | Accounts, quotations accept/reject, orders & tracker, invoices + PDF, receipt upload, files, support | Test as a customer | 1–2 wk |
| **5 Staff dashboard** | Overview, customers, enquiries, quotations (+PDF), orders, finance, products, roles, settings | Test as each role | 2 wk |
| **7 Testing** (Release 1) | Full test pass, mobile, performance, security review | Sign-off | 1 wk |
| **8 Deployment** | Live on offsetimpression.com, email domain, backups, monitoring | Go-live | 2–3 days |
| **Release 2** | Production, suppliers, expenses & reports, AI assistants, marketing workspace | — | 3–4 wk |
| **Later** | Payment gateway, international payments, Urdu/other languages, analytics, automations | — | as needed |

I will keep `docs/TASKS.md` updated with done / in-progress / pending items throughout.

---

## 12. Security checklist

- [ ] Row Level Security enabled on **every** table; default deny
- [ ] Staff-only data in separate tables; customer views expose only customer-safe fields
- [ ] Server re-checks permissions on every action; nothing trusted from the browser
- [ ] Zod validation on every form, server-side
- [ ] Secret keys (Supabase service key, AI, email, payment) only in Vercel environment settings; `.env` files never committed
- [ ] File uploads: type allow-list (PDF, AI, PSD, PNG, JPG, SVG, ZIP), size limit (~25 MB), private storage buckets, short-lived download links, random file names
- [ ] Rate limiting + spam protection (Cloudflare Turnstile) on quote, contact, login forms
- [ ] Payment status can only become *Confirmed* by authorised staff or a signed webhook
- [ ] Append-only activity log for quotes, prices, payments, status changes, role changes
- [ ] Two-step login (2FA) required for Owner and Accounts
- [ ] Security headers (CSP, HSTS), HTTPS everywhere
- [ ] Automated tests: customer A cannot see customer B; Production cannot see finance; etc.
- [ ] Daily database backups (Supabase paid plan) + documented restore steps
- [ ] Dependency updates and Supabase security advisor checks before launch

---

## 13. Information & assets I need from you

**Company facts** (I will not guess any of these)
1. Exact legal business name, year founded, ownership/brand story you're happy to publish
2. Full address, Google Maps link, phone numbers, WhatsApp business number, email, working hours
3. NTN / STRN — and whether quotations/invoices must show sales tax (GST), and at what rate
4. Bank account details for invoices (bank, title, IBAN, Raast ID) — *enter these yourself in Settings, not in chat*

**Products & capabilities**
5. Full product list per category, and **for each: in-house or via partner**
6. Materials, sizes, printing and finishing options you genuinely offer; confirmed minimum quantities
7. Is woven-label production in-house, partner, or not offered?
8. Machinery/processes you want mentioned (only if you want them public)
9. Industries you actually serve; any client names you have **written permission** to show
10. Certifications (e.g., for pharma packaging) — only real, current ones

**Business rules**
11. Standard advance % (e.g., 50%?) and payment terms
12. Quotation validity period; standard terms & conditions
13. Discount limits that need owner approval
14. Delivery: Karachi only at launch? Courier partners?
15. Approve or change the 4 staff roles; how many staff will use the system

**Assets**
16. Logo files (vector: AI/SVG/PDF) and any brand colours you want to keep
17. Real photographs of products, work samples, (optionally) premises — I can give you a simple photo checklist
18. Domain access: who holds `offsetimpression.com` and where it's registered; any existing email on it

**Accounts (I'll guide you step by step)**
19. GitHub account (to store the code)
20. Supabase project (choose Singapore or Mumbai region — closest to Karachi)
21. Resend account (for emails from `@offsetimpression.com`)
22. Later: AI provider account; payment gateway merchant account

---

## 14. Risks & limitations

| Risk | Impact | Mitigation |
|---|---|---|
| Missing business info / photos | Site looks unfinished | Clear placeholders; launch only when core facts are in |
| Placeholder images at launch | Weaker trust | Prioritise a simple product photo shoot (phone + daylight is fine to start) |
| Supabase free plan pauses idle projects and has no daily backups | Downtime / data loss | Use Supabase Pro (~US$25/month) before going live |
| Vercel Hobby plan is for non-commercial use | Terms violation | Vercel Pro (~US$20/month) for the live business site |
| Payment gateways need merchant onboarding (documents, weeks) | Delay | Launch with bank transfer; start gateway paperwork early if wanted |
| Staff adoption | System unused | Minimal screens, short training, start with Owner + 1 Sales user |
| Customers prefer WhatsApp to portals | Low portal use | Portal is optional; staff can create enquiries from WhatsApp chats; links in messages open straight to the right quote/invoice |
| WhatsApp automation | Official WhatsApp Business API needs Meta approval and costs per message | Launch with click-to-chat only; automate later if valuable |
| AI mistakes | Wrong info sent | Draft-only, human approval, no prices from AI |
| Email deliverability | Emails in spam | Proper domain setup (SPF/DKIM/DMARC) during deployment |
| Scope creep | Delays | Release plan above; new ideas go into a "later" list |
| Cloud session is temporary | Lost work | Commit to GitHub after every step |

**Expected running costs (approx., verify current pricing):** Supabase Pro ~$25/mo, Vercel Pro ~$20/mo, Resend free tier then ~$20/mo, AI a few $/mo, domain ~$15/yr. Roughly **US$50–70/month** in production.

---

## Decisions I need from you to start Phase 2

1. **Approve this plan** (or tell me what to change).
2. **Approve the four roles** in section 4, or adjust them.
3. **Confirm the "Ink & Paper" design direction** (copper accent) — or choose another accent (e.g., deep orange, oxblood).
4. **Confirm launch payments = bank transfer + manual verification** (gateway later).
5. **Confirm AI provider** recommendation (Claude) for Release 2.
6. **Send the items in section 13** you already have (start with 1, 2, 5, 16) — the rest can follow during Phase 2–3.
