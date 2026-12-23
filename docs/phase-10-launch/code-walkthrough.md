# Phase 10: Code Walkthrough

## 1. `next.config.ts`: rules for the browser

```ts
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  …
].join("; ");
```
A list of sentences, glued together with `; `. That's easier to read and change than one long line.

`headers()` gives Next.js a list: for every address (`/(.*)` means "anything"), send these headers. Next.js reads this file when the site is **built**.

`'unsafe-inline'` sounds bad, and it's a compromise. Next.js puts small scripts directly into its pages. To allow only *those*, each page would need a new secret word
for every visitor, and then no page could be prepared in advance. We keep the fast pages, and the other rules still stop data from leaving.

## 2. `lib/supabase/cookie-options.ts`: one place for the locks

Two files write the login cookie: `server.ts` (sign in, sign out) and `proxy.ts` (renews the login). If each had its own copy of the settings, one day somebody would change
only one of them.

`secure` is only on for the live site, because your computer uses `http://localhost`.

## 3. The migration: a waiting line and an honest count

- `limit_rows()` and `limit_bytes()` are the functions from Phase 7 and 8, with one new line each: `pg_advisory_xact_lock(…)`.
- It needs a number, so `hashtextextended` turns the workspace's id into one. The same id always gives the same number.
- `order by workspace_id`: if someone ever belongs to two workspaces, everybody takes the two locks in the same order. Otherwise two people could wait for each other
  forever. That's called a **deadlock**.
- `saved_bytes()` now also adds up the tasks.
- `keep_awake()` answers with the time. It's the only function in the database that works without signing in.

## 4. `app/api/keep-awake/route.ts` and `vercel.json`

```json
"schedules": { "keep-awake": { "schedule": "0 */4 * * *", "function": "api/keep-awake" } }
```
The five parts of `0 */4 * * *` mean: minute 0, every 4th hour, every day, every month, every weekday. This way of writing times is called **cron**.

`experimentalTriggers` makes the route private on the live site: only Vercel's clock can call it. So we need no password for it. On your computer it's an ordinary address, and
the browser tests call it.

If the database doesn't answer, the route returns 500. Then Vercel's list of runs shows it as failed, and you can see it.

`supportsCancellation` for the planner: without it, Vercel lets the function finish even if you pressed Stop, and the AI goes on writing with your key.

## 5. `app/not-found.tsx` and `app/error.tsx`

Next.js finds these files by their **names**.
- `not-found.tsx` is shown for unknown addresses, and when a page calls `notFound()`. Someone else's project looks exactly the same as one that never existed. So a stranger can't
  even find out that it exists.
- `error.tsx` is shown when a page breaks. It must start with `"use client"`, because "Try again" is a button. It never shows what went wrong: that's in our log.

## 6. `e2e/database.mjs`: Supabase in memory

`readdirSync(migrations).sort()` runs all migrations in order. A new migration is included by itself, because the file names start with a date.
`npm test` uses it for the isolation test, and the browser tests use it as their database.

## 7. `e2e/fake-services.mjs`: the pretend services

Read it in three parts:
1. **Signing in.** `/authorize` is where Google would ask who you are. Ours makes up a new user every time. That way tests can run at the same moment without
   getting in each other's way. The one-time code works once and only for the browser that started, like the real one.
2. **Tables.** Our app asks Supabase for things like `/rest/v1/projects?select=name&id=eq.123`. This part turns that into SQL and runs it **as the signed-in user**, so the real RLS decides.
3. **The AI.** The model's name decides the answer: `test-planner` writes a plan, `test-reader` quotes a passage, `test-chat` tries to sneak in a picture.

## 8. `e2e/reach-fake-ai.mjs`: testing without opening a hole

The live site refuses to call your own computer (the SSRF guard from Phase 4). But that's where the pretend AI runs. The easy way out would be a setting like
`ALLOW_LOCALHOST=true`. **Don't ever do that**: one day it's switched on for real.

Instead the test uses the address `https://pretend-ai.example`. The guard checks it as usual and lets it through, because it looks public. Only *behind* the guard, this small file leads the call
to the pretend AI. The app itself has no special case for tests.

## 9. `e2e/forgespace.spec.ts`: the tests

```ts
const test = base.extend<{ noSurprises: void }>({ noSurprises: [async ({ page }, use) => { …; await use(); expect(surprises).toEqual([]); }, { auto: true }] });
```
This wraps something around **every** test: before it, start listening for errors in the browser. `use()` runs the test. After it, there must have been none. So each test also
checks that our own CSP doesn't block our own site.

`makePdf` writes a tiny PDF by hand. A PDF is mostly text with a table at the end that says at which position each part starts.

## 10. `playwright.config.mts`

It starts the pretend services, builds the site and opens it on port 3100. The settings in `env` win over `.env.local`. That's the safety belt: a test can never
reach your real database. The encryption secret is made up anew for each run.
