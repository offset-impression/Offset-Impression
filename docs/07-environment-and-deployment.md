# 07 — Environment Variables, Local Development & Deployment

Keep this page updated in every milestone that adds a variable or a deployment step.

## Environment variables

| Variable | Where | Required from | Secret | Description |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | M1 | no | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser + server | M1 | no (RLS-protected) | Supabase **publishable** key (`sb_publishable_…`). A secret key here is rejected at start-up. |
| `NEXT_PUBLIC_SITE_URL` | browser + server | M1 | no | Canonical site URL (metadata, auth email redirects) |
| `SUPABASE_SECRET_KEY` | **server only** | local tests only (so far) | **yes** | Supabase **secret** key (`sb_secret_…`). Bypasses RLS. Used by the running app only in the WhatsApp chatbot webhook (after Meta's signature check, see AD-6); staff are added by email after they sign up. Local end-to-end tests use the *local* key to create test users. Never prefix with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | browser + server | optional | no | Cloudflare Turnstile site key: robot check on the website quote form and the sign-in, sign-up and password-reset forms (see "Spam check"). Set together with `TURNSTILE_SECRET_KEY`, or leave both empty (the form then relies on the honeypot, timing check and database throttle) |
| `TURNSTILE_SECRET_KEY` | **server only** | optional | **yes** | Cloudflare Turnstile secret |
| `RESEND_API_KEY` | **server only** | optional | **yes** | Resend API key for email. While empty, no email is sent and the thank-you page does not promise one |
| `EMAIL_FROM` | server only | optional | no | Sender, e.g. `Offset Impression <quotes@your-domain>`, on a domain verified in Resend |
| `ENQUIRY_NOTIFY_EMAIL` | server only | optional | no | Who is emailed about new website quote requests (defaults to the public contact email in `site_settings`) |
| `WHATSAPP_ACCESS_TOKEN` | server only | optional | **yes** | WhatsApp chatbot: permanent System User token with `whatsapp_business_messaging` (Meta Business Settings → System users) |
| `WHATSAPP_PHONE_NUMBER_ID` | server only | optional | no | WhatsApp chatbot: the Phone number ID from the Meta app's WhatsApp → API Setup page (not the phone number itself) |
| `WHATSAPP_APP_SECRET` | server only | optional | **yes** | WhatsApp chatbot: Meta app → App settings → Basic → App secret. Used to check that webhooks come from Meta |
| `WHATSAPP_VERIFY_TOKEN` | server only | optional | **yes** | WhatsApp chatbot: any long random text; the same value is typed into the Meta app's webhook settings |

Validation lives in `src/lib/env/schema.ts` (unit-tested). `next.config.ts` validates the public variables, so
`next dev`, `next build` and `next typegen` stop immediately with a message naming any missing or malformed variable.
`.env.example` lists them without values. Real values live in Vercel project settings (per environment) and in
a local, git-ignored `.env.local`.

## Local development

Requirements: Node.js 22.12+ (`.nvmrc`), Docker.

```bash
npm install
```

```bash
npm run db:start
```

```bash
npm run env:local
```

```bash
npm run dev
```

`db:start` runs the local Supabase stack and applies all migrations and `supabase/seed.sql`;
`env:local` writes `.env.local` for it. The app runs at http://localhost:3000; emails sent by local auth are
visible in Mailpit at http://127.0.0.1:54324.

| Command | What it does |
|---|---|
| `npm run check` | format check, lint, typecheck, unit tests |
| `npm run db:reset` | rebuild the local database from migrations + seed |
| `npm run db:test` | 150 lifecycle & security checks (pgTAP) on the local stack |
| `npm run db:test:pg` | same checks on a throwaway plain PostgreSQL (no Docker) |
| `npm run db:lint` | Supabase database linter; fails on warnings |
| `npm run db:types` / `db:types:check` | regenerate / verify `src/types/database.ts` |
| `npm run build` then `npm run test:e2e` | production build + Playwright tests (phone and desktop) |

New migration: `npx supabase migration new <name>`, write SQL, `npm run db:reset`, add checks to
`supabase/tests/shared/lifecycle.psql`, `npm run db:test`, `npm run db:types`.

> **If Docker image pulls fail** with a blocked `public.ecr.aws`/CloudFront or `ghcr.io` host (restricted networks),
> pull the same images from Docker Hub: `export SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io` before `npm run db:start`.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`:

1. **Checks**: `npm ci`, format check, lint, typecheck, unit tests.
2. **Database & app**: starts local Supabase (migrations + seed), database linter, pgTAP lifecycle tests,
   generated-types freshness, production build, Playwright E2E. Uploads the Playwright report on failure.

No secrets are needed in CI: it uses the local Supabase stack's development keys.

## Environments

| Environment | Supabase | Vercel | Data |
|---|---|---|---|
| Local | `npm run db:start` (Docker) | `npm run dev` | `seed.sql` (+ dev users from M2) |
| Staging | Supabase project `mulcauxieufknlsoyyah` (Singapore, `https://mulcauxieufknlsoyyah.supabase.co`) | staging/preview deployments | seed + test data, never real customers |
| Production | separate Supabase project (Pro plan recommended for backups/PITR) | production deployment | real data only, **no seed** |

## Setting up staging (one-time, needs account owner)

1. **Supabase**: create a project for staging (choose the region closest to customers).
   In *Authentication → URL configuration* set the site URL to the staging URL and add `https://<staging-domain>/**` as a redirect URL.
   Turn on *Confirm email* and leaked-password protection; minimum password length 10 with *letters and digits* required (matches the app's own rule).
2. Link and push the schema, then load the development seed (staging only):
   ```bash
   npx supabase link --project-ref <staging-project-ref>
   ```
   ```bash
   npx supabase db push --include-seed
   ```
3. **Vercel**: import the GitHub repository (framework preset Next.js; build command `npm run build`; Node.js 22).
   Add the three `NEXT_PUBLIC_*` variables for the staging environment (from Supabase *Project settings → API keys*).
   No secret key is needed on Vercel so far: every page and action acts as the signed-in person, checked by RLS.
4. Deploy, then verify: `https://<staging-domain>/api/health` returns `{"status":"ok","database":"ok"}`,
   and run the E2E suite against it: `E2E_BASE_URL=https://<staging-domain> npm run test:e2e`.

### Alternative: set up the database from the SQL Editor (no CLI)

When the Supabase CLI cannot reach the project, build a single all-or-nothing script and run it once on an
**empty** project in *SQL Editor → New query*:

```bash
scripts/build-bootstrap-sql.sh --with-seed > dist/staging-bootstrap.sql
```

It applies every migration, records each one in `supabase_migrations.schema_migrations` (so a later
`supabase db push` only applies newer migrations), and with `--with-seed` loads the development seed.
Omit `--with-seed` for production. Verified on an empty Supabase database: migrations recorded, 123/123 pgTAP checks pass.

To **upgrade** a project set up this way, build a script with only the newer migrations and run it the same way
(it fails as a whole, changing nothing, if anything goes wrong):

```bash
scripts/build-bootstrap-sql.sh --since 20261208000500 > dist/upgrade.sql
```

### Creating the first admin (one-time, per environment)

Staff are people who have signed up on the website and been given a role. The very first admin has to be
given that role in the database, because there is no admin yet to do it in the dashboard:

1. Sign up on the website with the owner's email and confirm it from the email link.
2. In Supabase *SQL Editor*, run (with that email):
   ```sql
   insert into public.staff_members (user_id, role)
   select id, 'admin' from auth.users where email = 'owner@example.com';
   ```
3. Sign in again: you land on the staff dashboard (`/admin`). Add every other staff member from *Staff*
   after they have signed up themselves.

## Spam check (Cloudflare Turnstile)

The quote form is verified by the app; the account forms are verified by Supabase Auth, because robots can
call Supabase directly without opening our pages. **Keep this order**, or nobody can sign in:

1. In Cloudflare *Turnstile*, create a widget for the website's domain. It gives a site key and a secret key.
2. In Vercel, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` for production, redeploy, and
   check that the check appears on `/sign-in`, `/sign-up` and `/forgot-password`.
3. Only then, in Supabase *Authentication → Bot and Abuse Protection*, enable CAPTCHA protection, choose
   Turnstile and enter the same **secret** key. Until this step the account forms are not protected.

To switch it off, go in reverse: Supabase first, then Vercel. Preview deployments share the same Supabase
project, so they need the site key too, and their domain must be allowed in the Turnstile widget.

## Deployment procedure

1. Merge to `main` only after CI is green.
2. Apply new migrations to staging (`supabase link` to staging, `supabase db push`), let Vercel deploy staging, run E2E against it.
3. Production: `supabase db push` to the production project (never with `--include-seed`), then promote the Vercel deployment.
4. Run Supabase security and performance advisors after each schema change.

## Supabase project settings checklist

- Auth: email confirmation on; site URL and redirect URLs set per environment; leaked-password protection on; minimum password length 10 with letters and digits (matches `supabase/config.jsonc` and the sign-up form).
- API: only the `public` schema exposed (GraphQL not used).
- Storage: bucket size limits and MIME types once confirmed (open question Q8); resumable uploads enabled.
- Database: point-in-time recovery on production; daily backups verified by a restore drill before launch.
