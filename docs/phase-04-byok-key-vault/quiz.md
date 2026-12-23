# Phase 4: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 77 tests and build pass. All flows tried in a browser, in development and in the production build. |
| Encryption | AES-256-GCM, new IV every time, label tied to workspace + provider + address, loud failure without a proper secret. |
| SSRF | Address checked while connecting; direct IPs, odd spellings, NAT64 and redirects covered. Tested against real DNS names that point at private addresses. |
| Secrets | The key is in no log, page, address bar or browser file. Unknown errors are never shown. |
| Honesty | The test says so when a server doesn't really check keys. |
| Packages | None added, so there's nothing new to keep updated. |
| Left for later | Rate limits (Phase 7). The model list and chat (Phase 5). |

---

## Self-check

<details><summary>1. Why do we encrypt API keys instead of hashing them?</summary>

A hash can't be turned back. We need the original key again to call the provider.
</details>

<details><summary>2. Someone steals the whole database. Can they use the keys?</summary>

No. The keys are scrambled, and the secret that unlocks them is kept in Vercel, not in the database.
</details>

<details><summary>3. What does the "label" (additional authenticated data) protect against?</summary>

Copying someone's encrypted key into another workspace, or pointing it at another server. The label no longer matches, so it won't unlock.
</details>

<details><summary>4. Is base64 a kind of encryption?</summary>

No. It's only a way to write bytes as letters. Anyone can turn it back.
</details>

<details><summary>5. What is SSRF, in one sentence?</summary>

Tricking someone else's server into calling an address that you can't reach yourself.
</details>

<details><summary>6. Why is it not enough to check the address before connecting?</summary>

The name could point at a public address during the check and at a private one a moment later. We check the very address we connect to.
</details>

<details><summary>7. Why don't we follow redirects?</summary>

A harmless public server could answer "go to 169.254.169.254 instead", which would walk straight around the guard.
</details>

<details><summary>8. OpenRouter answers 200 OK. Why isn't that proof that the key works?</summary>

Its model list is public, so it says OK to any key, or to none. We ask again without a key to find out.
</details>

<details><summary>9. Which status code usually means "wrong key", and which provider does it differently?</summary>

401. Google Gemini answers 400.
</details>

<details><summary>10. Why does the form use <code>method="post"</code>?</summary>

If it's sent before JavaScript has loaded, the browser's default (GET) would put the key into the web address, the history and the logs.
</details>

<details><summary>11. Why do we show only "Couldn't reach the server" and not the technical error?</summary>

Some errors repeat the whole request, including the key.
</details>

<details><summary>12. All flows worked on your computer. Why test the production build too?</summary>

The guard is only active there. One bug would have blocked every normal server on the live site while everything worked locally.
</details>

<details><summary>13. What happens if <code>KEY_ENCRYPTION_SECRET</code> is lost?</summary>

No saved key can ever be unlocked again. Users have to add their keys again. That's why you keep a copy in a password manager.
</details>

<details><summary>14. How do you know a security test is any good?</summary>

Break the security on purpose and see whether the test fails. If it still passes, the test is worthless.
</details>

**Got 11 or more right?** Tick Phase 4 in `docs/00-project/learning-progress.md`.
