# OnboardHQ — E-commerce Client Onboarding Hub

A centralised onboarding workspace for a SaaS company bringing new e-commerce
brands onto its product. One place to see every onboarding, the work that is
pending, what is blocked, and how the team is performing.

[![CI](https://github.com/PRAVEENCHOURASIA01/OnboardHQ/actions/workflows/ci.yml/badge.svg)](https://github.com/PRAVEENCHOURASIA01/OnboardHQ/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-4f46e5.svg)](LICENSE)

- **Live demo:** https://onboardhq-blue.vercel.app — click **Sign in as demo user**. The data is
  fictional, shared with every visitor and reset every night at 03:00 UTC.
- **Repository:** https://github.com/PRAVEENCHOURASIA01/OnboardHQ (MIT licensed — free to use,
  change and self-host)

![Dashboard](docs/screenshots/dashboard.png)

## Use it for your team

OnboardHQ is **self-hosted**: each company runs its own copy, with its own private database.
One deployment is one team workspace — everyone you add can see and work on all of your
onboardings. Running it on the free tiers of Supabase and Vercel takes about 15 minutes:

1. **Fork** this repository on GitHub.
2. **Create a Supabase project** (free tier is fine) and apply the schema:
   `npx supabase login`, `npx supabase link --project-ref <your-ref>`, `npx supabase db push`.
3. **Lock down sign-in:** in Supabase, _Authentication → Sign In / Providers_ → turn **off**
   "Allow new users to sign up".
4. **Deploy to Vercel:** import your fork (or use the button below) and set
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from
   _Supabase → Project Settings → API Keys_. Do **not** add the secret key or the `DEMO_LOGIN_*` variables.
5. **Point Supabase at your site:** _Authentication → URL Configuration_ → Site URL = your Vercel URL.
6. **Add your team:** _Supabase → Authentication → Users → Add user_ for each teammate
   (email + password, tick "Auto confirm"). They sign in at your Vercel URL.
7. Start adding clients. Skip the seed script for a real workspace — it creates demo data.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FPRAVEENCHOURASIA01%2FOnboardHQ&project-name=onboardhq&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY&envDescription=From%20Supabase%20%E2%86%92%20Project%20Settings%20%E2%86%92%20API%20Keys.%20Apply%20the%20migrations%20first%20%28see%20README%29.)

A day in the tool: managers start on **Overview** (what is overdue or blocked today), open a
client to tick off checklist stages and move its status, log follow-ups with due dates, report
and resolve blockers, and leave internal notes. Every change is recorded in the client's
timeline, and **Analytics** shows completion rate, time to onboard and workload.

---

## 1. The business problem

A SaaS company has just signed ~20 e-commerce brands. Each must go through an
onboarding process (kick-off, collect business details, verify requirements,
configure the account, set up products, test, hand over) before it gets value
from the product.

Today that process lives in spreadsheets, email threads, chat messages and
documents. Managers can't answer simple questions quickly:

- How many brands are we onboarding, and how many are done?
- What's overdue? What's due this week?
- Which clients are stuck, and why?
- Are we getting faster or slower?

**OnboardHQ answers all four on one screen**, and gives the team a single
workflow for doing the work, so the answers stay true.

## 2. What it does

| Module                  | What the manager gets                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**           | KPIs (total, active, completed, overdue tasks, open blockers), pipeline by status, a prioritised "Needs attention" list, onboarding trend, live activity feed                          |
| **Clients**             | Searchable, filterable, sortable, paginated client list; add/edit/delete with validation; on-hold clients visually flagged                                                             |
| **Client page**         | Overview, the 8-stage checklist with live progress, tasks, blockers, internal notes, full activity timeline                                                                            |
| **Onboarding workflow** | Default checklist created automatically; controlled status transitions (no nonsensical jumps; can't complete with pending stages; on-hold/resume; reopen)                              |
| **Tasks & follow-ups**  | Create/edit/delete, assign, prioritise, due dates, one-click complete, filters (status, priority, type, overdue/today/this week), search                                               |
| **Blockers**            | Report, track (open → in progress → resolved), severity, mandatory resolution notes, history in the timeline                                                                           |
| **Analytics**           | Completion rate, average onboarding duration, overdue work, open blockers, onboardings over time, clients by status, task completion by priority — with metric definitions on the page |

Every number is a live database query. There is no hard-coded data in the UI.

## 3. Technology

| Layer              | Choice                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| Frontend           | Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, shadcn/ui (Base UI), Lucide icons |
| Forms & validation | React Hook Form + Zod (schemas shared by forms and server)                                                |
| Tables & charts    | TanStack Table, Recharts                                                                                  |
| Backend            | Next.js Server Actions + Server Components, Supabase (PostgreSQL, Auth, RLS)                              |
| Testing            | Vitest + React Testing Library, Vitest DB integration tests, Playwright                                   |
| Delivery           | GitHub Actions CI, Vercel, Supabase Cloud                                                                 |

## 4. Architecture

```
Browser ──► Next.js on Vercel
             ├─ proxy.ts           refreshes the session; redirects signed-out users to /login
             ├─ Server Components  read data as the signed-in user (lib/services)
             ├─ Server Actions     every mutation: verify session → Zod → DB → revalidate (lib/actions)
             └─ Client Components  forms, tables, charts, optimistic checklist
                        │  publishable key + user JWT (never the secret key)
                        ▼
             Supabase PostgreSQL
             ├─ Row Level Security      team-only access, own-profile/own-note rules
             ├─ RPC                     create_client_with_onboarding (atomic), metrics, trend
             ├─ Triggers                status workflow, timestamps, activity log
             └─ View client_overview    derived progress (never stored)
```

**Design principle: the database protects the data.** Rules that matter for
integrity — valid status transitions, "can't complete with pending stages",
"resolving needs notes", progress, the audit log — are enforced in Postgres.
The UI mirrors them for a good experience, but cannot bypass them.

Source layout:

```
src/
├── app/(auth)/login             sign-in
├── app/(dashboard)/             authenticated shell
│   ├── overview/ (+ analytics)  dashboard & analytics
│   ├── clients/ (+ [id])        client list & client page
│   ├── tasks/ (+ blockers)      tasks, follow-ups & blockers
│   └── settings/                profile, team, checklist template
├── components/                  ui/ (shadcn), shared/, dashboard/, clients/, tasks/, blockers/
├── lib/domain/                  pure business rules (unit tested)
├── lib/validations/             Zod schemas
├── lib/services/                server-only queries
├── lib/actions/                 Server Actions
├── lib/supabase/                Supabase clients
├── proxy.ts                     auth redirect + session refresh
└── types/                       generated DB types + domain types
supabase/migrations/             the schema (single source of truth)
scripts/seed.ts                  reproducible demo data
tests/{unit,integration,e2e}     automated tests
```

More detail: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) (decisions,
phases, limitations) and [DATABASE_DESIGN.md](DATABASE_DESIGN.md) (schema,
constraints, RLS, metric definitions).

## 5. Database schema (summary)

`profiles` (team members, 1:1 with Supabase Auth users) · `clients` ·
`onboarding_stage_templates` (the default checklist) · `onboarding_stages` ·
`tasks` (with `category = follow_up` for follow-ups) · `blockers` ·
`internal_notes` · `activity_logs` (append-only, written by triggers).

UUID keys, foreign keys with deliberate delete rules (client delete cascades;
user delete keeps work as "Unassigned"), `CHECK` constraints for every status
value and timestamp invariant, and indexes for the filters the app uses. See
[DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## 6. Getting started (local)

Prerequisites: Node 22+, Docker (for the local Supabase stack).

```bash
git clone https://github.com/PRAVEENCHOURASIA01/OnboardHQ.git
cd OnboardHQ
npm install
```

Start Supabase locally (applies the migrations automatically):

```bash
npm run db:start
```

Create `.env.local` from the example and fill it with the values printed by
`npx supabase status -o env` (`API_URL`, `PUBLISHABLE_KEY`, `SECRET_KEY`):

```bash
cp .env.example .env.local
```

Choose a demo password (`DEMO_USER_PASSWORD`, 10+ characters), then seed and run:

```bash
npm run db:seed
```

```bash
npm run dev
```

Open http://localhost:3000 and sign in with `DEMO_USER_EMAIL` /
`DEMO_USER_PASSWORD`.

## 7. Environment variables

| Variable                                  | Used by                             | Exposed to browser?                              |
| ----------------------------------------- | ----------------------------------- | ------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`                | app                                 | yes (public)                                     |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`    | app                                 | yes (public, safe with RLS)                      |
| `SUPABASE_SECRET_KEY`                     | seed script, integration tests only | **never** — not needed by the app or Vercel      |
| `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`   | seed script, tests                  | no                                               |
| `DEMO_LOGIN_EMAIL`, `DEMO_LOGIN_PASSWORD` | app (optional, public demo only)    | shown on the sign-in page — **public** by design |

The app validates its environment at start-up (`src/lib/env.ts`) and fails with
a clear message if something is missing. Supabase's newer publishable/secret
keys are used; legacy `anon`/`service_role` keys also work in the same slots.

## 8. Supabase configuration

- **Auth:** email + password. Public sign-up is disabled
  (`supabase/config.jsonc` locally; _Authentication → Sign In / Providers →
  Allow new users to sign up = off_ in the cloud). Team accounts are created by
  an administrator (Dashboard → Authentication → Add user) or by the seed script.
- **URL configuration (cloud):** set _Site URL_ to the production URL and add
  it to _Redirect URLs_.
- **RLS:** enabled on every table by the migration — nothing to configure by hand.

## 9. Migrations

All schema changes are SQL migrations in `supabase/migrations/`.

```bash
npx supabase migration new <name>    # create a migration
npx supabase db reset                # local: rebuild from migrations
npx supabase link --project-ref <ref>
npx supabase db push                 # apply pending migrations to the cloud project
npm run db:types                     # regenerate src/types/database.ts
```

## 10. Seed data — reset & reseed

```bash
npm run db:reset     # local: drop, re-apply migrations, re-seed (destructive)
npm run db:seed      # local: re-seed only (wipes clients first)
```

The seed creates 3 fictional managers, 18 fictional brands across all statuses,
28 tasks/follow-ups (some overdue, some due this week), 11 blockers (open and
resolved), notes, and a back-dated activity history. It refuses to run against
a non-local project unless you pass `--allow-remote`
(`npm run db:seed -- --allow-remote`), because it deletes existing clients.

To seed the hosted project, keep its values in a gitignored `.env.cloud.local`
(same keys as `.env.example`, with the cloud secret key) and export them for
one run, so `.env.local` keeps pointing at your local stack:

```bash
(set -a; source .env.cloud.local; set +a; npm run db:seed -- --allow-remote)
```

## 11. Development commands

| Command                       | Purpose                       |
| ----------------------------- | ----------------------------- |
| `npm run dev`                 | Dev server                    |
| `npm run build` / `npm start` | Production build / serve      |
| `npm run typecheck`           | TypeScript (strict)           |
| `npm run lint`                | ESLint                        |
| `npm run format`              | Prettier                      |
| `npm run check`               | typecheck + lint + unit tests |

## 12. Testing

| Suite                | Command                    | What it covers                                                                                                                                                                                                                                                                                         |
| -------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit & component     | `npm run test:unit`        | status transition map, progress formula (incl. zero items), overdue logic, metric formulas, Zod validation, DB-error mapping, search sanitising, badges/progress/pipeline/empty-state rendering                                                                                                        |
| Database integration | `npm run test:integration` | RLS (anon blocked, own-profile only, append-only log, author-only notes), atomic client + checklist creation and rollback, progress view, every status transition vs the UI map, completion guard, task/blocker timestamps and activity logs, cascade deletes, metrics vs an independent recomputation |
| End-to-end           | `npm run test:e2e`         | login/logout, protected routes, wrong-password error, the full manager workflow (create client → checklist → status → follow-up → blocker → resolve → dashboard), server-side filters & pagination, mobile layout                                                                                      |

Integration tests only run against local Supabase (they refuse other URLs).
E2E tests can verify a deployment: `E2E_BASE_URL=https://… E2E_USER_EMAIL=… E2E_USER_PASSWORD=… npm run test:e2e`.
CI (`.github/workflows/ci.yml`) runs everything against a throwaway Supabase stack.

## 13. Deploying to Vercel

1. **Supabase Cloud:** create a project. Then link it and push the migrations:
   `npx supabase link --project-ref <ref>` and `npx supabase db push`.
2. **Auth settings:** disable sign-ups; set Site URL / Redirect URLs to your
   Vercel domain.
3. **Demo data (optional):** put the cloud URL and secret key in a local env
   file and run `npm run db:seed -- --allow-remote`.
4. **Vercel:** _Add New → Project → Import_ the GitHub repo (framework: Next.js,
   defaults are fine). Add `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for Production and Preview. Do **not**
   add the secret key — the app doesn't use it.
5. Deploy, then verify with the e2e suite against the live URL.

**Running a public demo** (what https://onboardhq-blue.vercel.app does): seed the project,
then set `DEMO_LOGIN_EMAIL` / `DEMO_LOGIN_PASSWORD` in Vercel to the seeded demo account. The
sign-in page then offers one-click demo access and every page shows a "public demo" banner.
`.github/workflows/demo-reset.yml` re-seeds the database nightly (03:00 UTC, or on demand from
the Actions tab). It runs only when the repository variable `DEMO_RESET_ENABLED` is `true`, and
needs the variables `DEMO_SUPABASE_URL`, `DEMO_USER_EMAIL` and the secrets
`DEMO_SUPABASE_SECRET_KEY`, `DEMO_USER_PASSWORD`. GitHub pauses scheduled workflows after 60
days without repository activity; re-enable it from the Actions tab if that happens.

**Current production setup:** Vercel project `onboardhq` (region iad1, auto-deploys
from `main`) on Supabase Cloud project `vqwddjjrlzxnlcnexmre` (us-east-1). Verified on
2026-12-17: all 9 Playwright tests passed against the live URL (the workflow test
creates and then deletes its own `E2E Brand …` client), no console errors or failed
requests on any page, no secrets in the 30 client JS chunks or the HTML, and anonymous
API requests are denied on every table, view and RPC.

## 14. Screenshots

|                                              |                                                      |
| -------------------------------------------- | ---------------------------------------------------- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Analytics](docs/screenshots/analytics.png)         |
| ![Clients](docs/screenshots/clients.png)     | ![Client detail](docs/screenshots/client-detail.png) |
| ![Tasks](docs/screenshots/tasks.png)         | ![Mobile](docs/screenshots/mobile.png)               |

## 15. Known limitations

- One shared team workspace per deployment; no per-client permissions or admin role yet.
- Teammates are added in the Supabase dashboard; there is no in-app invite flow yet.
- In the public demo, a visitor could change the demo account's password through the Supabase
  API; the nightly reset restores it.
- "Today" (for overdue) is the UTC date so the UI and SQL metrics agree.
- Follow-ups surface on the dashboard; there are no email reminders.
- Seeded activity history is reconstructed to look realistic; live history is recorded by triggers.

See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for the full list.

## Contributing & license

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and the
[code of conduct](CODE_OF_CONDUCT.md). Report security issues privately as described in
[SECURITY.md](SECURITY.md).

OnboardHQ is released under the [MIT License](LICENSE).
