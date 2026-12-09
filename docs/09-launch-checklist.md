# 09 — Launch checklist (for the owner)

Everything the app needs has been built and tested. These steps need **you** (or someone you trust with
your accounts), because they involve your passwords, your business details or your money. Never paste
passwords or secret keys into a chat — type them only into the Supabase, Vercel or Resend websites.

Tick each one off. The order matters for the first five.

## 1. Bring the staging database up to date
- In GitHub, open the latest upgrade script that Claude prepared (or ask for a new one), then in
  **Supabase → your staging project → SQL Editor → New query**, paste it and press **Run**.
  It changes nothing if anything goes wrong.
- Current upgrade: migrations 9–12 (enquiries, payments, production files, notifications).
  Built with `scripts/build-bootstrap-sql.sh --since 20261211000100`.

## 2. Make yourself the first admin (if not done yet)
See [07 — Creating the first admin](07-environment-and-deployment.md#creating-the-first-admin-one-time-per-environment).

## 3. Enter your business details
- **Settings → Bank details**: bank name, account title, account number, IBAN, payment instructions.
  Until then customers see “To be added”.
- Contact details, address, phone, WhatsApp and working hours (open question Q18).
- Send the real logo when ready (Q16); the app icon is a temporary “Oi” monogram.

## 4. Check the staging site yourself (about 30 minutes)
Use your phone. Sign up as a test customer with a second email address, then:
1. Send an enquiry with a file.
2. As admin: make a quotation and send it. (Customer gets a notification.)
3. As the customer: accept it. An order appears.
4. As admin: upload a proof. As the customer: approve it.
5. As the customer: report a bank transfer with a screenshot. As admin: verify it and confirm payment for production.
6. Production: add a job card, start it, complete it, record a quality check.
7. Dispatch: add a shipment, mark it dispatched, then delivered.
8. As the customer: press **Order again**.
Write down anything that looks wrong or confusing and send it to Claude.

## 5. Email (optional but recommended)
- Create a free account at resend.com, add your domain (e.g. `offsetimpression.com`) and follow their
  steps to verify it (Q22: whoever manages your domain can do this).
- In **Vercel → Project → Settings → Environment Variables** add `RESEND_API_KEY` (from Resend) and
  `EMAIL_FROM` (for example `Offset Impression <orders@offsetimpression.com>`), and
  `ENQUIRY_NOTIFY_EMAIL` (the inbox that should receive website requests). Redeploy.

## 6. Legal pages
- Read the draft **Privacy policy** and **Terms** pages (marked “Draft for review”). Have them checked,
  then send the approved text to Claude to publish (Q17).

## 7. Production (the real site)
1. Create a **new** Supabase project for production (Singapore or Mumbai region is closest to Karachi).
   Turn on **Point-in-time recovery** (paid add-on) or at least check daily backups are on.
2. Set it up with `scripts/build-bootstrap-sql.sh` **without** `--with-seed` (no sample products).
3. In Supabase **Authentication → URL configuration** set the site URL to your real domain.
4. In Vercel, add the production environment variables (same names as staging, production values).
5. Connect your domain in Vercel (Q22).
6. Make yourself admin on production (step 2 again), enter bank details (step 3 again).
7. Add your real products in **Catalogue** (Q7) — the sample products are not in production.

## 8. Safety checks before telling customers
- [ ] **Restore drill**: in Supabase, restore a backup into a new temporary project and check that
      orders are there. Then delete the temporary project. Write the date here: ________
- [ ] Error alerts: create a free Sentry account (or similar) and send Claude the project's public DSN
      (this one is not secret) so errors are reported to you.
- [ ] Run Supabase **Advisors** (Security and Performance) and send Claude anything they flag.
- [ ] Ask Claude to run Lighthouse and the full test suite against staging.
- [ ] Add your staff in **Staff** (after they sign up), choosing admin or production for each (Q12).

## What customers will never be asked for
Card numbers. The app does not take card payments and does not store card details. A payment counts only
after an admin checks it has really arrived.
