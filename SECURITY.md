# Security policy

## Reporting a vulnerability

Please report security problems **privately** — not in a public issue or pull request.

Use GitHub's private reporting: go to the repository's **Security** tab →
**Report a vulnerability**. Include what you found, how to reproduce it, and the impact
you expect. You will get a reply within a few days, and credit in the fix if you want it.

## Scope

In scope: the application code, database migrations (RLS policies, functions, grants) and
the CI workflows in this repository.

Out of scope: the public demo's sample data (anyone signed in to the demo can change it by
design; it is reset nightly), and issues in Supabase, Vercel or other upstream services —
report those to the vendor.

## Supported versions

Only the latest `main` branch receives security fixes.

## For people running their own copy

- Keep `SUPABASE_SECRET_KEY` out of Vercel and out of the browser; the app never needs it.
- Leave public sign-ups disabled in Supabase Auth — every signed-in user can see all
  onboarding data in a workspace.
- Never set `DEMO_LOGIN_EMAIL` / `DEMO_LOGIN_PASSWORD` on a deployment that holds real data;
  they publish a login on the sign-in page.
