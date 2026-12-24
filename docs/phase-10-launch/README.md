# Phase 10: Safety review & launch

**Goal:** look at ForgeSpace the way an attacker would, close what's open, let a robot test the whole site, and share the link.

## What was built

| Piece | File | What it does |
|---|---|---|
| Rules for the browser | `next.config.ts` | Tells browsers what our pages may load and where they may send things |
| Locked login cookies | `lib/supabase/cookie-options.ts` | JavaScript can't read them, and they only travel over https |
| Limits without a gap | `supabase/migrations/20261229000000_launch.sql` | Many requests at the same moment can't slip past a limit anymore. Tasks count too |
| Keep-awake check | `app/api/keep-awake/route.ts`, `vercel.json` | Asks the database for the time every four hours, so Supabase doesn't put it to sleep |
| Stop really stops a plan | `vercel.json` | On the live site, Stop now also ends the request at your AI provider |
| Friendly error pages | `app/not-found.tsx`, `app/error.tsx` | "This page doesn't exist" and "Something went wrong" |
| Browser tests | `e2e/`, `playwright.config.mts` | A robot signs in, plans, uploads and asks, in a real browser |
| Isolation test in `npm test` | `supabase/tests/rls_isolation.test.ts` | The script you paste into Supabase now also runs by itself |
| Runbook | [../00-project/runbook.md](../00-project/runbook.md) | What to do when something goes wrong |

New packages, only for testing: `@playwright/test`, `@electric-sql/pglite`, `@electric-sql/pglite-pgvector`. No new secrets.

## What the review found

| # | Found | How bad | Now |
|---|---|---|---|
| 1 | 20 requests at the same moment got **60 projects** past a limit of 50, and **24.5 MB** past 11 MB | One person could fill everyone's free database | Fixed, measured on a real Postgres |
| 2 | The board's tasks didn't count toward the 10 MB | Same | Fixed |
| 3 | No security headers at all | If a hole is ever found, nothing would soften it | Fixed |
| 4 | Login cookies could be read by JavaScript | Same | Fixed |
| 5 | Stop on a plan didn't reach the AI provider on the live site | You'd pay for words you never see | Fixed (for chat it worked) |
| 6 | Supabase also accepts sign-ups with e-mail and password | Someone could make thousands of accounts without Google | Switched off in both databases (Step B). Since [Phase 12](../phase-12-email-sign-in/README.md) it's on again, with a confirmation email and limits |
| 7 | The database would fall asleep after a quiet week | Nobody can sign in | Checked every 4 hours |
| 8 | The home page promised that every AI answer knows your project | Not true | Text corrected |

Looked at and found fine: keys are encrypted and never sent to the browser · nobody can reach other users' data · our server can't be sent to internal addresses · every input is checked ·
AI answers can't bring pictures or code · signed-in pages are never cached · no secret was ever on GitHub · no package with a known hole.

---

## Setup (your steps)

### Step A: Dev database (`forgespace-dev`)
In the Supabase **SQL Editor**:
1. Paste and run `supabase/migrations/20261229000000_launch.sql` (**once**) → "Success. No rows returned".
2. Paste and run `supabase/tests/rls_isolation.sql` → `ALL ISOLATION TESTS PASSED`.

### Step B: Close the side door (in `forgespace-dev`)
1. **Authentication → Sign In / Providers**:
   - **Email** → switch it **off** → Save.
   - **Allow anonymous sign-ins** → must be **off**.
   - **Allow new users to sign up** → must stay **on**, or new people can't join with Google.
2. **Authentication → URL Configuration → Redirect URLs**: only `http://localhost:3000/**`.

### Step C: Try it on your computer
Sign out and in again with Google. Then open a project and its board.

### Step D: The same for the live database (`forgespace-prod`)
Steps A and B again, **before** the push. Check the project name at the top! Only the address is different: Redirect URLs has only
`https://forgespaceai.vercel.app/**`. Remove any other address, above all an old `…vercel.app` name you gave up: someone else could take that
name and catch the logins sent there.

### Step E: After the push
Sign in on the live site, once on your computer and once on your phone. A few hours later, look at Vercel → **Observability → Schedules**: `keep-awake` should have run.

### Step F: Share it 🎉
> I built ForgeSpace: describe a software idea and get a plan with tasks, then ask questions about your PDFs and see the page each answer comes from. Free, no ads, bring your own AI
> key (Gemini has a free one). https://forgespaceai.vercel.app

Start with 5 people you know. Watch one of them use it **without helping**. You'll learn more from that than from any test.

---

## Running the tests

| Command | What it does | Time |
|---|---|---|
| `npm test` | 146 small tests, including the isolation test on a database in memory | 4 s |
| `npm run test:browser` | Builds the real site and clicks through it in Edge or Chrome | 30 s |

The browser tests use pretend versions of Supabase and an AI provider. They never touch your real data, and they work while `npm run dev` is running.

## Troubleshooting

| You see | Meaning | Fix |
|---|---|---|
| Vercel: `keep-awake` failed, and Logs say `Could not find the function public.keep_awake` | The migration is missing on that database | Run it there |
| `trigger "limit_bytes" for relation "tasks" already exists` | You ran the migration a second time | Nothing to do, it's already in |
| New people get "Sign-in didn't work", but you can sign in | **Allow new users to sign up** is off | Switch it on |
| Something on a page doesn't load, and the browser's console says "Content Security Policy" | The new rules block it | If it should be allowed, add it in `next.config.ts` |
| `npm run test:browser`: `http://127.0.0.1:54321/ready is already used` | An earlier test run is still open | Close that terminal |

## Checklist: launch

- [x] `npm run lint`, `npm test` (146 tests), `npm run test:browser` (9 tests) and `npm run build` pass
- [x] Isolation test: 61 holes opened on purpose, all noticed
- [x] Browser tests: 4 protections removed on purpose, all noticed
- [x] 20 requests at the same moment on a real Postgres: the limits hold, nothing gets stuck
- [x] Attacks from phases 5 to 9 repeated, development and production: same results as before
- [x] Packages: no known holes, signatures checked. Git history: no secrets
- [x] GitHub warns about packages with holes (Dependabot alerts)
- [x] Dev: migration, sign-in, PDF upload and questions work
- [x] Prod: migration, isolation test and Redirect URLs done by the owner
- [x] Dev and prod: e-mail sign-up is off (dev checked from outside, prod switched off by the owner)
- [x] Live: security headers, error pages, sign-in, plan and document questions
- [ ] Live: `keep-awake` ran
- [ ] Link shared

## Files in this folder

| File | Read it for |
|---|---|
| [learn.md](learn.md) | Thinking like an attacker, cookies, browser rules, kinds of tests, monitoring |
| [code-walkthrough.md](code-walkthrough.md) | Every changed file, piece by piece |
| [design.md](design.md) | The map of attacks, the waiting line in the database, how the tests are built |
| [claude-code-prompt.md](claude-code-prompt.md) | The prompt that rebuilds this phase |
| [quiz.md](quiz.md) | Review notes and self-check questions |
