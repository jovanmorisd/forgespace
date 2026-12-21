# Phase 3: Workspaces, Projects & Account Deletion

**Goal:** every user gets a private workspace, can create and delete projects in it, can delete their
whole account, and **can never see anyone else's data**.

## What was built

| Piece | File | What it does |
|---|---|---|
| Database migration | `supabase/migrations/20261221000000_workspaces_projects.sql` | Tables, security rules, signup trigger, delete-account function |
| Isolation test | `supabase/tests/rls_isolation.sql` | Proves Bob can't read, change, delete or join Alice's data |
| Validation rules | `lib/validation.ts` | What counts as a valid project name, description, ID, delete confirmation |
| Validation tests | `lib/validation.test.ts` | 7 automated tests (`npm test`) |
| Server Actions | `app/dashboard/actions.ts` | Create project, delete project, delete account |
| Forms | `app/dashboard/forms.tsx` | New-project form, delete button, delete-account form (Client Components) |
| Dashboard | `app/dashboard/page.tsx` | Your projects list + the forms |
| Privacy page | `app/privacy/page.tsx` | Now mentions projects and the delete button |

New packages (pinned): `zod` 4.6.7, `vitest` 5.1.2 (dev only). `@types/node` was updated to v24 to match your Node version.

## How to apply the database changes (per Supabase project)

There's no command-line tool for this yet. You paste SQL into **Supabase → SQL Editor** and click **Run**:

1. The migration file, **once per project** (dev first, then prod).
2. The isolation test, any time. It cleans up after itself and ends with `ALL ISOLATION TESTS PASSED`.

## Troubleshooting (what actually happened to us)

**Live dashboard: "Your workspace wasn't found"** while everything worked locally. Your PC uses **dev** and the
live site uses **prod**, and the migration had only been run on dev. Check in the prod SQL Editor:
```sql
select to_regclass('public.workspaces'), to_regclass('public.workspace_members'), to_regclass('public.projects');
```
`NULL` = table missing → run the migration on that project. This is the risk ADR-012 warned about.
Since then, real database errors are written to **Vercel → Logs** (`[db] …` lines, via `lib/log.ts`), so the cause
shows up right away instead of hiding behind a friendly message.

## Run the tests

```powershell
npm test
```

## Checklist: Phase 3 is done when

- [x] `npm run lint`, `npm test` (7 tests) and `npm run build` pass
- [x] Dev: migration applied, isolation test passes
- [x] Locally: create a project, see it listed, delete it
- [x] Prod: migration applied, isolation test passes
- [x] Live: create and delete a project on https://forgespaceai.vercel.app

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | SQL basics, keys, cascades, RLS, grants, triggers, Zod, forms with state, testing |
| [code-walkthrough.md](code-walkthrough.md) | The migration and every new file, piece by piece |
| [design.md](design.md) | Database diagram, the two locks, what happens on signup and delete |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
