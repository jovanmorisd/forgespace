# Phase 10: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 146 small tests, 9 browser tests and the build pass. |
| Security | 61 holes in the database and 4 in the website, opened on purpose, were all noticed. |
| Limits | Held with 20 requests at the same moment on a real Postgres. Before this phase they didn't. |
| Found by trying it | The textbook rule `form-action 'self'` would have broken sign-in on slow connections. |
| Can only be seen live | That the schedule runs, and that Stop on a plan reaches the AI provider. Both depend on Vercel. |
| Known limit | Someone with many Google accounts can use up the free plans. The site pauses, it never costs money. |
| Known limit | `'unsafe-inline'` for scripts: a stricter rule would make every page slower. |
| Left for later | Tests that run on GitHub with every push. Useful once more people work on the code. |

---

## Self-check

<details><summary>1. What is a threat model?</summary>

A list of what's worth attacking, where something from outside comes in, and what stops it. You make it before you fix things.
</details>

<details><summary>2. We never show HTML from an AI. Why do we need a CSP as well?</summary>

For the day someone makes a mistake. Each layer assumes that the one before it failed: defense in depth.
</details>

<details><summary>3. What does <code>HttpOnly</code> change for an attacker who got code into our page?</summary>

The code can't read the login cookie, so it can't send your login to someone else.
</details>

<details><summary>4. Two requests both count 30 of 50 projects and are happy. Why are there 60 afterwards?</summary>

Neither could see the other's rows yet, because neither was finished. Both were right on their own.
</details>

<details><summary>5. How does the lock fix that, and why doesn't it slow down other users?</summary>

The second request waits until the first is saved, and then counts again. The lock belongs to one workspace, so strangers have their own.
</details>

<details><summary>6. Why couldn't an ordinary test find this mistake?</summary>

Ordinary tests do one thing after another. The mistake only exists when things happen at the same moment.
</details>

<details><summary>7. A test has been green for a year. Does it work?</summary>

You don't know. Break the thing it protects on purpose. If the test stays green, it's useless.
</details>

<details><summary>8. Why does the pretend Supabase use a real Postgres?</summary>

So the real rules count. A made-up database would let everything through, or whatever we thought of.
</details>

<details><summary>9. Why is <code>ALLOW_LOCALHOST=true</code> for tests a bad idea?</summary>

It's a switch that turns a protection off. One day it's on where it shouldn't be. Our test leads the call elsewhere *behind* the guard instead.
</details>

<details><summary>10. Someone opens the address of your project. Why do we say "doesn't exist" and not "forbidden"?</summary>

"Forbidden" would tell them that it exists.
</details>

<details><summary>11. A push broke the live site. What do you do first?</summary>

Instant Rollback in Vercel. First make it work for people again, then look for the mistake.
</details>

<details><summary>12. What does <code>0 */4 * * *</code> mean?</summary>

At minute 0 of every 4th hour, every day.
</details>

## Try it yourself

1. Run `npm run test:browser`. Then change the text "Create project" in `app/dashboard/forms.tsx`, and run it again. Read the error. Change it back.
2. Watch the robot work: `npx playwright test --headed --workers=1`.
3. Open the live site, press `F12` → **Network**, reload, click the first line and find `content-security-policy` under **Response Headers**.
4. In the console of the live site, run `document.cookie`. Then run `fetch("https://example.com")` and read what the browser says.
5. Write a tenth browser test: rename a project and check that the new name is still there after `page.reload()`.
