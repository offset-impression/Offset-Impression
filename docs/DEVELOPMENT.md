# Development guide

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Start the site locally on http://localhost:3000 |
| `npm run build` | Production build |
| `npm run check` | Type-check, lint and unit tests |
| `npm run test:db` | Apply all migrations to a throwaway local PostgreSQL and run the security tests |

## Project layout
- `app/`: pages. `(auth)` = login/register, `account/` = customer portal, `admin/` = staff dashboard
- `components/ui/`: design-system building blocks. `components/app/`: shared app pieces
- `lib/supabase/`: database clients (`server.ts` acts as the user; `admin.ts` bypasses security and is for narrow, trusted server tasks only)
- `lib/auth/session.ts`: the single place that reads the logged-in user (`requireCustomer`, `requireStaff(permission)`)
- `supabase/migrations/`: database changes, applied in order
- `supabase/tests/`: security tests (`local-shim.sql` imitates Supabase auth/storage for local testing only)
- `supabase/seed.sql`: DEMO data for local development only

## Security model (short)
1. The browser only ever has the publishable key. Secret keys are server-only.
2. Every table has Row Level Security. Customers see only rows for their `customer_id`; staff see what their role's permissions allow (`private.has_permission`).
3. Business rules are enforced by database triggers (they cannot be bypassed from the browser):
   totals, document numbers, quotation approval, frozen documents, payment verification, order history, activity log.
4. Staff-only notes live in separate tables (`enquiry_notes`, `order_internal_notes`, `customer_notes`).
5. Production staff read order lines through `order_items_spec`, which has no prices.

## Local PostgreSQL for `npm run test:db`
Any PostgreSQL 15+ server works. Set `PGHOST`, `PGPORT` and `PGUSER` if it is not at `/var/tmp/oi-pg:54329`.

## Next.js 16 notes
- `proxy.ts` replaces `middleware.ts`.
- Cache Components is on: anything that reads the session must sit inside `<Suspense>`.
- Read `node_modules/next/dist/docs/` before using unfamiliar APIs.
