# Contributing to OnboardHQ

Thanks for helping! Bug reports, fixes, docs and focused features are all welcome.

## Before you start

- **Bugs:** open an issue with steps to reproduce (the bug template asks for what we need).
- **Features:** open an issue first so we can agree on scope. OnboardHQ deliberately stays
  small — no billing, chatbots or automation engines — so a quick discussion saves you work.
- **Security problems:** do **not** open a public issue — see [SECURITY.md](SECURITY.md).

## Local setup

You need Node.js 22+, Docker (for the local Supabase stack) and Git.

```bash
git clone https://github.com/<you>/OnboardHQ.git && cd OnboardHQ
npm install
cp .env.example .env.local      # fill in the values printed by the next command
npm run db:start                # starts local Supabase in Docker
npm run db:reset                # applies migrations and seeds demo data
npm run dev                     # http://localhost:3000
```

Full details are in the [README](README.md#6-getting-started-local).

## Making a change

1. Fork the repo and create a branch from `main`.
2. Keep the change focused; one topic per pull request.
3. Follow the existing structure:
   - **Business rules that protect data** (status transitions, completion rules, audit log)
     belong in the database — add a **new** migration in `supabase/migrations/`
     (`npx supabase migration new <name>`). Never edit a migration that has already shipped.
   - Server reads go through `src/lib/services`, writes through Server Actions in
     `src/lib/actions` (session check → Zod validation → database → revalidate).
   - Never use the Supabase secret key in app code; the app runs with the user's session only.
4. Add or update tests: unit tests in `tests/unit`, database tests in `tests/integration`,
   browser flows in `tests/e2e`.
5. Run the checks before pushing:

   ```bash
   npm run check              # typecheck + lint + unit tests
   npm run test:integration   # needs local Supabase running
   npm run test:e2e           # needs the dev server and seeded data
   npm run format             # Prettier
   ```

6. Open a pull request and fill in the template. CI runs the same checks.

## Code style

TypeScript strict, Prettier (`.prettierrc.json`), ESLint. Prefer small, readable components and
plain names over clever abstractions. UI uses shadcn/ui (Base UI) components in
`src/components/ui` — compose them rather than editing them.

## Licence

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
