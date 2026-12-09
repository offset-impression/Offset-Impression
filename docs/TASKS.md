# Task tracker

Legend: ✅ done · 🟡 in progress · ⬜ not started · ⏸ waiting on owner

## Phase 1 — Planning ✅
- ✅ Plan presented (docs/PHASE-1-PLAN.md). Proceeding on recommended defaults: 4 roles, copper accent, bank transfer at launch, Claude for AI (Release 2). Any of these can still change.

## Phase 2 — Foundation ✅ (connection to your Supabase pending)
- ✅ Next.js 16 + TypeScript + Tailwind project
- ✅ Design system "Ink & Paper" — tokens, fonts, buttons, form fields, badges, messages, photo placeholders, order tracker (`/design-system`)
- ✅ Database migrations for all Release 1 tables (`supabase/migrations/`)
- ✅ Row Level Security on every table + permission system (owner, sales, production, accounts)
- ✅ Workflow rules in the database: document numbers, totals, approval before sending, frozen prices after sending, payment verification, order status history, activity log
- ✅ File storage buckets with access rules
- ✅ Login, registration (email confirmation), forgot/reset password, log out
- ✅ Session refresh + protected `/account` and `/admin` areas
- ✅ Security headers, robots.txt
- ✅ Automated tests: 70 database security checks (`npm run test:db`), 11 unit tests (`npm test`)
- ⏸ Create Supabase project and connect it (owner steps in docs/SETUP.md)
- ⏸ Push code to GitHub (owner creates repository — docs/SETUP.md)
- ⬜ Re-run the security tests against the real Supabase project once connected
- ⬜ Configure Supabase email templates & custom SMTP (Resend) — before launch

## Phase 3 — Public website ✅ (content waiting on owner)
- ✅ Header (5-item menu + Request a quote), mobile menu, footer, floating WhatsApp button
- ✅ Home: hero, categories, featured products, about intro, in-house vs partner, how it works, selected work, call to action
- ✅ Products: all-products page, 3 category pages, product pages (specs, sourcing badge, quote + WhatsApp buttons, related products)
- ✅ About, Capabilities, Industries, How we work, Bulk orders, Contact
- ✅ Privacy policy and Terms: **drafts**, must be reviewed before launch
- ✅ Request a quote: 3 steps, questions change per product type, artwork upload (direct to secure storage), spam traps, reference number, thank-you page
- ✅ New enquiries notify Owner + Sales in the dashboard (database rule, tested); email notifications ready (switch on with Resend keys)
- ✅ SEO: page titles/descriptions, clean URLs, sitemap.xml, robots.txt, structured data (organisation, breadcrumbs)
- ✅ Catalogue and contact details read from the database; placeholder catalogue (from the brief only) until real products are added
- ✅ Tested: build, 18 unit tests, quote form flow in a browser, no sideways scrolling on mobile on any page
- ⏸ Real content: see docs/BUSINESS-INFO-NEEDED.md (every gap is shown on the site as "To be added: …")
- ⬜ Turn on Turnstile spam protection and Resend email (keys needed, before launch)
- ⬜ Clean-up job for abandoned file uploads (later)
- ⬜ City pages (e.g. Lahore) when Stage 2 starts

## Phase 4 — Customer portal ⬜
## Phase 5 — Staff dashboard ⬜
## Phase 7 — Testing ⬜
## Phase 8 — Deployment ⬜

## Known follow-ups
- Add Cloudflare Turnstile (spam protection) to login/register/quote forms — Phase 3.
- Artwork buckets accept any file type (design files often lack a proper type); the server will check file extensions on upload — Phase 3/4.
- Two-step login (2FA) for Owner and Accounts — Phase 5.
- Release 2 tables (production tasks, suppliers, expenses, marketing content) are deliberately not created yet.
