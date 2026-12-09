# 04 — Application Structure

Next.js 16 (App Router, Cache Components) + TypeScript (strict) + Tailwind CSS 4, deployed on Vercel.
Feature-first modules so each business area keeps its queries, actions, validation and UI together.

Items marked **(M#)** do not exist yet and arrive in that milestone; everything else exists now.

```
offset-impression/
├── .github/workflows/ci.yml         CI: checks job + database/build/E2E job
├── docs/                            product & engineering documentation
├── supabase/
│   ├── config.jsonc                 local Supabase stack config (Supabase CLI 3)
│   ├── migrations/                  schema — source of truth
│   ├── seed.sql                     development seed (never production)
│   └── tests/
│       ├── shared/lifecycle.psql    the 150 lifecycle & security checks (shared body)
│       ├── database/lifecycle.test.sql   pgTAP wrapper → `npm run db:test`
│       └── local-pg/*.psql          plain-PostgreSQL wrapper + Supabase stand-in → `npm run db:test:pg`
├── scripts/
│   ├── db-test-local.sh             DB tests on a throwaway PostgreSQL (no Docker)
│   ├── write-local-env.sh           writes .env.local from the running local stack
│   ├── check-db-types.sh            fails if src/types/database.ts is stale
│   └── (test users are created by tests/e2e/support.ts against LOCAL Supabase only)
├── public/                          static assets; PWA icons                          (M10)
├── src/
│   ├── proxy.ts                     Next.js 16 "proxy" (formerly middleware): session refresh
│   ├── app/
│   │   ├── layout.tsx               root layout: skip link, header, footer, metadata
│   │   ├── globals.css              Tailwind + design tokens
│   │   ├── (public)/                public website: home, services/[category],
│   │   │                            products/[slug], quote (+ thank-you), about, capabilities,
│   │   │                            industries, process, bulk-orders, contact, privacy, terms
│   │   ├── sitemap.ts, robots.ts, not-found.tsx, error.tsx
│   │   ├── api/health/route.ts      health check: app + database reachability
│   │   ├── manifest.ts, sw.ts, offline/                                               (M10)
│   │   ├── (public)/custom-quote/                                                     (M4)
│   │   ├── (auth)/sign-in, sign-up, forgot-password, auth/callback                    (M2)
│   │   ├── onboarding/                                                                 (M2)
│   │   ├── account/…                customer area                                     (M2–M9)
│   │   └── admin/…                  staff area                                        (M2–M10)
│   ├── features/                    accounts, catalogue, enquiries, artwork, quotations,
│   │                                orders, payments, production, quality, delivery   (M2+)
│   │                                each: queries.ts, actions.ts, schemas.ts, components/
│   ├── features/catalogue/          public catalogue queries (cached, anonymous client)
│   ├── features/quote-requests/     visitor quote form, schema, server action
│   ├── components/
│   │   ├── site/                    website header, footer, sections, cards, WhatsApp
│   │   └── ui/                      accessible primitives (button, field, badge, notice)
│   ├── lib/
│   │   ├── env/
│   │   │   ├── schema.ts            Zod schemas for env vars (unit-tested; used by next.config.ts)
│   │   │   ├── public.ts            validated NEXT_PUBLIC_* values
│   │   │   └── server.ts            validated server-only values (`server-only`)
│   │   ├── supabase/
│   │   │   ├── server.ts            user-scoped client (cookies) — Server Components, actions
│   │   │   ├── client.ts            browser client — uploads & realtime only
│   │   │   ├── public.ts            anonymous client for public data; safe in `use cache`
│   │   │   ├── proxy.ts             session refresh used by src/proxy.ts
│   │   │   └── admin.ts             secret-key client — bypasses RLS; staff invites/scripts only
│   │   ├── money.ts                 decimal-string money formatting (no floats)
│   │   ├── site/                    confirmed facts, contact details, email, Turnstile, WhatsApp links
│   │   ├── auth/session.ts          getViewer, requireUser, requireAccount, requireStaff, requireAdmin (M2)
│   │   ├── errors.ts, action.ts     DB error mapping; typed server-action wrapper      (M2)
│   └── types/database.ts            generated: `npm run db:types`
├── tests/
│   ├── unit/                        Vitest (node environment)
│   └── e2e/                         Playwright — every test on a phone and a desktop profile
├── next.config.ts                   env validation at start-up, security headers
├── vitest.config.mts, playwright.config.ts, eslint.config.mjs, .prettierrc.json
├── .env.example, .nvmrc
└── package.json
```

## Conventions

- **Reads**: Server Components call `features/*/queries.ts` with the request-scoped client. RLS limits rows; queries select explicit columns.
- **Cache Components**: anything that reads cookies (the signed-in user) renders inside a `<Suspense>` boundary. Public data may use `use cache` with `createPublicClient()`, never with the cookie-based client.
- **Writes**: Server Actions in `features/*/actions.ts`: `Zod.parse` → Supabase insert/update or RPC → revalidate. Every action returns `{ ok: true, data } | { ok: false, error, fieldErrors }`.
- **Workflow changes always go through the RPCs**, never by updating status columns.
- **Money**: PostgREST returns `numeric` as JSON numbers, which JavaScript reads as floats. Always select money columns cast to text (for example `.select("total::text, deposit_required_amount::text")`), format with `lib/money.ts`, and never do money arithmetic in JavaScript — totals come from the database.
- **No secrets in client code**: `lib/env/server.ts` and `lib/supabase/admin.ts` are `server-only`.
- **Types** regenerate after every migration (`npm run db:types`); CI fails if they are stale.
- **Accessibility**: every input has a label; status is shown with text as well as colour; visible focus ring from `globals.css`.
- **Formatting**: Prettier (with Tailwind class sorting); CI fails on unformatted code.
