# Implementation plan

Living document: what was planned, what is done, and what comes next.

## Scope (80/20)

Six core modules only: Dashboard, Client management, Onboarding workflow,
Tasks & follow-ups, Blockers, Basic analytics. Deliberately **out of scope**:
AI features, automation engines, billing, granular roles, integrations,
real-time chat, notification/reminder engines.

## Main user journeys

1. **Morning check-in** — open Overview → KPIs, pipeline, "Needs attention"
   (urgent blockers, overdue tasks, follow-ups due this week, on-hold clients).
2. **New brand signed** — Clients → Add client → checklist created
   automatically → open client page.
3. **Run the onboarding** — tick checklist stages, move status forward (only
   valid moves offered), add notes.
4. **Daily work** — Tasks page: filter open/overdue/follow-ups, complete from
   the row checkbox, schedule follow-ups.
5. **Unblock** — report a blocker on a client, mark in progress, resolve with
   notes; resolution recorded in the timeline.
6. **Review performance** — Overview → Analytics: completion rate, average
   duration, trend, status mix, task completion.

## Architecture

```
Browser ──► Next.js 16 (App Router, Vercel)
              ├─ proxy.ts             optimistic auth redirect + session refresh
              ├─ Server Components    read via lib/services/* (user session, RLS)
              ├─ Server Actions       lib/actions/*: auth check → Zod → DB → revalidatePath
              └─ Client Components    forms (RHF + Zod), tables (TanStack), charts (Recharts)
                         │
                         ▼
            Supabase (Auth + PostgreSQL)
              ├─ RLS policies (team model)
              ├─ RPC: create_client_with_onboarding, get_dashboard_metrics, get_onboarding_trend
              ├─ Triggers: status workflow, completed_at sync, activity logging
              └─ View: client_overview (derived progress)
```

`src/` layout:

| Path                                                            | Responsibility                                                             |
| --------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `app/(auth)`                                                    | Login page                                                                 |
| `app/(dashboard)`                                               | Authenticated shell + Overview, Clients, Tasks, Settings                   |
| `components/ui`                                                 | shadcn/ui primitives (Base UI)                                             |
| `components/{dashboard,clients,tasks,blockers,settings,shared}` | Feature and shared components                                              |
| `lib/domain`                                                    | Pure business rules (status map, progress, overdue, metrics) — unit tested |
| `lib/validations`                                               | Zod schemas shared by forms and server actions                             |
| `lib/services`                                                  | Server-only read queries                                                   |
| `lib/actions`                                                   | Server Actions (all mutations)                                             |
| `lib/supabase`                                                  | Supabase clients (server + proxy)                                          |
| `types`                                                         | Generated DB types + domain types                                          |

## Key decisions

| Decision                                                      | Why                                                                                     |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Business rules in Postgres (triggers, CHECKs, RPC)            | Integrity holds for every writer; UI can't bypass it                                    |
| Progress computed in a view, never stored                     | Cannot drift from the checklist                                                         |
| Activity log written by triggers                              | Complete, tamper-resistant history with no app code to forget                           |
| App uses only the publishable key + user session              | RLS is enforced on every request; secret key never reaches the app                      |
| Server Actions for mutations, `revalidatePath` for freshness  | Lists/dashboards update without manual refresh or client caches                         |
| URL search params drive filters/pagination; SQL does the work | Shareable views; scales beyond one page of data                                         |
| TanStack Table for rendering only                             | Sorting/filtering/paging already happen server-side                                     |
| Cache Components disabled                                     | Every page is per-user and per-request; the flag added constraints with no benefit here |
| "Today" = UTC date everywhere                                 | Server, browser and `current_date` agree on "overdue"                                   |
| Text + CHECK instead of Postgres enums                        | Same safety, easier migrations                                                          |

## Phases

| Phase                                                                                         | Status          |
| --------------------------------------------------------------------------------------------- | --------------- |
| 1. Inspect & plan (empty repo, Next 16 + Supabase local)                                      | ✅ Done         |
| 2. Foundation: Next.js, Tailwind 4, shadcn/ui, Supabase SSR, env validation, auth, proxy      | ✅ Done         |
| 3. Database: migration, constraints, indexes, RLS, RPCs, triggers, seed                       | ✅ Done         |
| 4. Modules: dashboard, clients, client detail, workflow, tasks, blockers, analytics, settings | ✅ Done         |
| 5. Design polish: loading skeletons, empty/error states, responsive, hydration-safe times     | ✅ Done         |
| 6. Testing: 47 unit/component, 23 DB integration, 9 Playwright e2e; typecheck, lint, build    | ✅ Done (local) |
| 7. GitHub, CI, Supabase Cloud, Vercel deployment, production verification                     | ✅ Done¹        |

¹ Except the Supabase Site URL / redirect URL, a dashboard-only setting listed below.

## Deployment checklist

- [x] Repository pushed to GitHub
- [x] CI workflow (typecheck, lint, unit, integration on local Supabase, build, e2e)
- [x] Supabase Cloud project created (us-east-1); both migrations applied, schema fingerprint-matched to local, security advisor clean
- [x] Auth: sign-ups disabled (verified via `/auth/v1/settings`)
- [ ] Auth: Site URL + redirect URL set to the Vercel domain (dashboard step; not needed for password sign-in)
- [x] Demo account and data seeded on the cloud project
- [x] Vercel project linked to GitHub (auto-deploys `main`); `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set
- [x] Production verification at https://onboardhq-blue.vercel.app: 9/9 e2e, console clean, client-bundle secret scan clean, anon API access denied

## Known limitations

- Single-team access model: no per-client permissions or admin role (by design for v1).
- Business day is UTC; a team far from UTC sees "overdue" flip at UTC midnight.
- No email reminders for follow-ups (dashboard surfaces them instead).
- Activity history from the seed is reconstructed, not recorded live.
- Manager list = all profiles; deactivating a member requires deleting the auth user.
