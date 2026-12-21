# Phase 2: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint and build pass. The real sign-in round trip is tested after the account setup (see README checklist). |
| Security | PKCE flow, `getClaims()` (verifies signatures), allow-listed redirects, no open redirect, `server-only` guard, no secret keys in code, user-editable metadata only displayed. |
| Cost | The proxy runs only on `/dashboard`; the landing and error pages are static. |
| Simplicity | No browser Supabase client and no auth UI library. Sign-in is one form + one Server Action. |
| Left for later | No automated tests: this phase is wiring to outside services, and the round trip is checked by hand. Tests start with our own logic in Phase 3. |

---

## Self-check

<details><summary>1. What's the difference between authentication and authorization?</summary>

Authentication = who you are. Authorization = what you're allowed to do.
</details>

<details><summary>2. Does ForgeSpace ever see your Google password?</summary>

No. Google checks it and only tells Supabase who you are.
</details>

<details><summary>3. Why does the server call <code>getClaims()</code> instead of just reading the cookie?</summary>

Cookies can be edited by anyone with the browser. `getClaims()` verifies the token's signature, so forged or edited tokens are rejected.
</details>

<details><summary>4. What does the <code>NEXT_PUBLIC_</code> prefix mean, and what must never use it?</summary>

The value gets sent to the browser. Secrets (service keys, encryption keys) must never use it.
</details>

<details><summary>5. Why does the dashboard check the session again if the proxy already did?</summary>

Defense in depth: if the proxy's matcher changes or breaks, the page still protects itself.
</details>

<details><summary>6. What does <code>await</code> do?</summary>

Pauses that function until a Promise has its answer, without freezing the rest of the app.
</details>

<details><summary>7. What does <code>data?.claims</code> do if <code>data</code> is <code>null</code>?</summary>

Returns `undefined` instead of crashing.
</details>

<details><summary>8. Why is the proxy matcher only <code>/dashboard/:path*</code>?</summary>

Only signed-in pages need it. Running it on every page would waste free-plan function calls.
</details>

<details><summary>9. Why does the callback always redirect to <code>/dashboard</code> and not to an address from the URL?</summary>

To prevent an "open redirect", where an attacker crafts a link that bounces users through ForgeSpace to a fake site.
</details>

<details><summary>10. Could you decide "is this user an admin?" from <code>user_metadata</code>?</summary>

No. Users can edit their own `user_metadata`. Permission data must come from somewhere only the server controls.
</details>

<details><summary>11. Why does your PC use <code>forgespace-dev</code> and the live site <code>forgespace-prod</code>?</summary>

So experiments and test data never touch real users' data.
</details>

<details><summary>12. Why does Google want a privacy policy before anyone can use "Sign in with Google"?</summary>

So people can see who runs the app and what it does with their data. Fake sign-in apps are a common way to steal accounts.
</details>

<details><summary>13. In <code>&lt;LegalPage title="Terms"&gt;...&lt;/LegalPage&gt;</code>, what is <code>children</code>?</summary>

Everything between the opening and closing tags: the page's text.
</details>

**Got 10 or more right?** Tick Phase 2 in `docs/00-project/learning-progress.md`.
