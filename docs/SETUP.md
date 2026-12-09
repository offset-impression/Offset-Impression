# Setup steps for the owner

Plain-language steps. You never need to type commands. **Never paste passwords, keys or tokens into chat**;
whenever a secret is needed, Claude opens a secure form, or you type it into Supabase/Vercel yourself.

---

## Step 1 — GitHub (stores the code safely)
1. Go to https://github.com and sign up (free) or log in.
2. Click **New repository**. Name: `offset-impression-360`. Choose **Private**. Do not add any files. Click **Create repository**.
3. Tell Claude the repository name (for example `your-username/offset-impression-360`). Claude will connect it and upload the code.

## Step 2 — Create the Supabase project (the database)
1. Log in at https://supabase.com/dashboard.
2. Click **New project**.
   - Name: `offset-impression-360`
   - Database password: click **Generate**, then save it in a password manager. *Do not send it to Claude.*
   - Region: **Singapore (ap-southeast-1)** or **Mumbai (ap-south-1)**, the closest to Karachi.
3. Wait for the project to finish setting up (1–2 minutes).
4. Tell Claude the **project reference**: the short code in the address bar after `/project/` (for example `abcdefghijklmno`). It is not secret.

## Step 3 — Give Claude secure access to set up the database
Claude needs a **Supabase access token** to create the tables and security rules. You don't paste it into chat:
1. In Supabase, go to **Account (top-right) → Access Tokens → Generate new token**. Name it `claude-setup`.
2. When Claude asks, a **secure form** appears in the app. Paste the token there only.
3. After the setup is finished, you can delete the token in the same place. Claude will remind you.

With it, Claude will:
- apply the database migrations (tables, security rules, storage)
- set login rules: email confirmation on, passwords of at least 10 characters with letters and numbers
- set the website address for email links
- run the security tests against your real project

## Step 4 — Make yourself the Owner
1. Once the website preview is online (Phase 3), register an account with your email and confirm it.
2. Claude then grants that account Owner access. This is a one-time action.

## Step 5 — Vercel (website hosting), from Phase 3
Claude will guide you to import the GitHub repository into Vercel and add these settings
under **Project → Settings → Environment Variables**:

| Name | Where to find it | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your website address | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys (publishable) | No |
| `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys (secret) | **Yes**: type it into Vercel only |

## Before going live (Phase 8)
- Upgrade Supabase to **Pro** (daily backups, no pausing) and Vercel to **Pro** (commercial use).
- Connect `offsetimpression.com`, then set up email sending (Resend) so emails come from your domain.
