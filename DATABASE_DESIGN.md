# Database design

OnboardHQ stores everything in one PostgreSQL database managed by Supabase. The
schema lives in reviewed migrations:
[`20261217000000_initial_schema.sql`](supabase/migrations/20261217000000_initial_schema.sql)
(everything below) and
[`20261217000100_revoke_trigger_function_execute.sql`](supabase/migrations/20261217000100_revoke_trigger_function_execute.sql)
(removes API `EXECUTE` on trigger functions, per the Supabase security advisor).

The guiding rule: **business rules that protect data integrity live in the
database**, so they hold no matter which code path (UI, script, SQL console)
writes the data. The application layer adds friendly validation on top.

## Entity overview

```
auth.users 1─1 profiles ──┐ (assigned manager / author / actor)
                          │
clients 1─* onboarding_stages      (checklist, created from onboarding_stage_templates)
        1─* tasks                  (category: task | follow_up)
        1─* blockers
        1─* internal_notes
        1─* activity_logs          (append-only audit trail)
```

| Table                        | Purpose                                                | Key constraints                                                                                                        |
| ---------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `profiles`                   | One row per team member, linked 1:1 to `auth.users`    | Created by trigger on sign-up; `id`/`email` immutable via trigger                                                      |
| `clients`                    | The e-commerce brands being onboarded                  | Status `CHECK`; `target_completion_date >= start_date`; email format; `completed_at` set **iff** status is `completed` |
| `onboarding_stage_templates` | The default 8-stage checklist (single source of truth) | Read-only for users                                                                                                    |
| `onboarding_stages`          | Per-client checklist items                             | `UNIQUE(client_id, stage_order)`; `completed_at` set iff `completed`                                                   |
| `tasks`                      | Work items and follow-ups                              | Category/priority/status `CHECK`s; `completed_at` set iff `completed`                                                  |
| `blockers`                   | Issues blocking onboarding                             | Severity/status `CHECK`s; `resolved_at` set iff `resolved`; **resolution notes required to resolve**                   |
| `internal_notes`             | Team-only notes about a client                         | Author-only update/delete (RLS)                                                                                        |
| `activity_logs`              | Chronological history per client                       | Written only by triggers; users can read, never write                                                                  |

All primary keys are UUIDs (`gen_random_uuid()`), all timestamps are
`timestamptz` with defaults, and every table has `created_at`/`updated_at`
(maintained by a shared `set_updated_at` trigger) except the append-only log.

Status values are `text` columns guarded by `CHECK` constraints rather than
Postgres enums: equally safe, and simpler to evolve with a migration.

### Deletion behaviour

- Deleting a **client** cascades to its stages, tasks, blockers, notes and
  activity (a client's history has no meaning without the client).
- Deleting a **team member** sets `assigned_manager_id` / `author_id` /
  `actor_id` to `NULL` — work and history are kept, shown as "Unassigned".
- Templates are never deleted by users.

### Indexes

Chosen for the queries the app actually runs: status and manager filters on
`clients`, brand-name search (`lower(brand_name)`), `updated_at` sort; foreign
keys on every child table; a **partial index** on open tasks by `due_date`
(overdue/upcoming lists) and on unresolved blockers by severity; and
`(client_id, created_at desc)` on activity and notes for timelines.

## Business logic in the database

### 1. Atomic client creation — `create_client_with_onboarding(...)`

A PL/pgSQL function (`SECURITY INVOKER`, so RLS still applies) that inserts the
client and copies the 8 template stages in **one transaction**. The
`client_created` activity row is written by an `AFTER INSERT` trigger inside the
same transaction. If anything fails — e.g. a target date before the start
date — nothing is kept. There is never a client without a checklist. (Covered
by an integration test.)

### 2. Controlled status workflow — trigger `enforce_client_status_rules`

```
New → Requirements Pending → Setup In Progress → Testing → Completed
 ↑            ↓ (back one step to correct a mistake)           ↓ reopen to Testing
 └──── any active stage ⇄ On Hold ────┘
```

- `is_valid_status_transition(from, to)` is the allow-list.
- Moving to **Completed** is rejected while any checklist stage is pending.
- `completed_at` is stamped on completion and cleared on reopen.
- New clients must start as `new`.

The same map is mirrored in `src/lib/domain/status.ts` so the UI only offers
valid moves; an integration test checks all 36 `(from, to)` pairs agree.

### 3. Derived progress — view `client_overview`

`progress = round(completed_stages / total_stages × 100)`, `0` when there are
no stages. It is **computed, never stored**, so it cannot drift from the
checklist. The view (`security_invoker = true`) also joins the manager's name
and counts open blockers, so the client list is one query.

### 4. Audit trail — logging triggers

`AFTER` triggers on `clients`, `onboarding_stages`, `tasks`, `blockers` and
`internal_notes` write human-readable entries (`status_changed`,
`stage_completed`, `task_completed`, `blocker_resolved`, …) with the acting user
from `auth.uid()`. They run as `SECURITY DEFINER` through `log_activity`, which
is revoked from API roles — users can read the log but never forge or edit it.
The trigger functions themselves are also revoked from `anon`/`authenticated`
(Postgres checks `EXECUTE` only when a trigger is created, not when it fires).

### 5. Metrics — `get_dashboard_metrics()` and `get_onboarding_trend(months)`

| Metric                     | Definition                                                    |
| -------------------------- | ------------------------------------------------------------- |
| Total clients              | `count(*)` of clients                                         |
| Active onboardings         | clients with status ≠ Completed (includes On Hold)            |
| Completed onboardings      | clients with status = Completed                               |
| Completion rate            | completed ÷ total × 100 (1 decimal; `NULL` when no clients)   |
| Avg. onboarding duration   | `avg(completed_at::date − start_date)` over completed clients |
| Overdue tasks              | status ≠ completed **and** `due_date < current_date`          |
| Open blockers              | status ≠ resolved                                             |
| Trend: active at month end | started before month end and not completed by then            |
| Trend: completed in month  | `completed_at` within the month                               |

`current_date` is UTC; the app uses the same UTC business day
(`src/lib/dates.ts`) so the UI and the metrics always agree.

## Row Level Security

Model: a **single internal onboarding team** — every authenticated member can
work on every client; anonymous users get nothing.

| Table                      | select | insert          | update           | delete          |
| -------------------------- | ------ | --------------- | ---------------- | --------------- |
| profiles                   | team   | (trigger only)  | **own row only** | —               |
| clients, tasks, blockers   | team   | team            | team             | team            |
| onboarding_stages          | team   | team (via RPC)  | team             | (cascade only)  |
| onboarding_stage_templates | team   | —               | —                | —               |
| internal_notes             | team   | **as self**     | **author only**  | **author only** |
| activity_logs              | team   | (triggers only) | —                | —               |

`anon` has all table privileges revoked. The Next.js app only ever uses the
publishable key plus the user's session, so these policies are enforced on
every request; the secret key is used solely by the seed script and tests.

## Seed data

`scripts/seed.ts` (run with `npm run db:seed`) creates three fictional
managers, 18 fictional brands across every status, 28 tasks/follow-ups (overdue,
upcoming and completed), 11 blockers (open and resolved), notes, and a
back-dated activity history. Clients are created through the same RPC and walked
through the real status workflow, so seed data obeys every rule above.
