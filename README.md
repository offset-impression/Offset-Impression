# OFFSET IMPRESSION

A mobile-first printing, packaging and production platform. Customers discover products, request quotations,
upload artwork, approve proofs, pay, and track production and delivery through one managed service.

**Status:** Milestone 1 (project foundation) and the public website built and verified locally. Next: Milestone 2 (authentication & accounts).
See [docs/06-milestones.md](docs/06-milestones.md).

## Quick start

Requires Node.js 22.12+ and Docker.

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

Open http://localhost:3000 (health check: http://localhost:3000/api/health).
All commands, CI and deployment: [docs/07-environment-and-deployment.md](docs/07-environment-and-deployment.md).

## Documentation

| Doc                                                                  | Contents                                                                                 |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [01 Product requirements](docs/01-product-requirements.md)           | Roles, workflow, functional requirements, business rules → enforcement → tests           |
| [02 Architecture](docs/02-architecture.md)                           | System design, architecture decisions, security model, status machines, testing strategy |
| [03 Database schema](docs/03-database-schema.md)                     | ERD, tables and access, workflow functions, storage, enquiry-form format                 |
| [04 Application structure](docs/04-application-structure.md)         | Next.js folder layout and coding conventions                                             |
| [05 Screens](docs/05-screens.md)                                     | All 45 MVP screens with routes and milestones                                            |
| [06 Milestones](docs/06-milestones.md)                               | M0–M10 with scope, exit tests and business inputs needed                                 |
| [07 Environment & deployment](docs/07-environment-and-deployment.md) | Environment variables, environments, deployment steps                                    |
| [08 Open questions](docs/08-open-questions.md)                       | Decisions needed from the business (nothing here is guessed)                             |

## Database

Migrations: [`supabase/migrations/`](supabase/migrations). Development seed: [`supabase/seed.sql`](supabase/seed.sql).
Lifecycle & security tests (150 checks): `npm run db:test` (local Supabase, pgTAP) or `npm run db:test:pg` (plain PostgreSQL).

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Supabase (Auth, PostgreSQL with RLS, Storage) · Vercel · Vitest · Playwright
