# Phase 12: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 160 small tests, 14 browser tests and the build pass. |
| Security | Same answers for strangers, one-time links with a click, fresh link for a new password, only codes in the logs. |
| Found by looking | A long email address made three pages wider than a phone. No test noticed. |
| Found by reading Supabase's code | "Too many emails" is only answered for addresses with an account. Shown on the page, it would have given them away. |
| Known limit | Tested with a pretend Supabase. The first real email is sent when you do Step B. |
| Known limit | If the connection drops while a form is being sent, you see our error page and have to type again. |
| Known limit | No check against robots yet, only limits. See [design.md](design.md). |

---

## Self-check

<details><summary>1. Can we send you your old password if you forgot it?</summary>

No. We only have a hash, and a hash can't be turned back. A site that can send you your old password stores it badly.
</details>

<details><summary>2. Two people have the same password. Do they have the same hash?</summary>

No. Everyone gets a different salt.
</details>

<details><summary>3. Why does the page behind the link ask for a click?</summary>

Mail programs open links by themselves and would use them up. And you should notice when a stranger made an account with your address.
</details>

<details><summary>4. What's wrong with the message "There's no account with this email"?</summary>

It tells strangers who has an account and who doesn't.
</details>

<details><summary>5. You're signed in. Why can't you simply open <code>/new-password</code>?</summary>

Because then anyone at your unlocked computer could change your password and take the account.
</details>

<details><summary>6. The page already checks that. Why does <code>saveNewPassword</code> check it again?</summary>

A Server Action is a public address. You can call it without ever opening the page.
</details>

<details><summary>7. What are the three things <code>useActionState</code> gives you?</summary>

The last answer, what the form should do, and whether we're still waiting.
</details>

<details><summary>8. Why does the server send the email address back to the form?</summary>

React empties the form after every try. This way you don't have to type it again. The password isn't sent back.
</details>

<details><summary>9. What address does <code>app/(account)/sign-up/page.tsx</code> have?</summary>

`/sign-up`. Round brackets only group files.
</details>

<details><summary>10. Why is the limit 20 emails an hour, and not 1000?</summary>

Gmail allows 500 a day, and 20 × 24 = 480. It also means that a robot can make at most 20 accounts an hour.
</details>

## Try it yourself

1. Switch JavaScript off (`F12` → `Ctrl+Shift+P` → "Disable JavaScript") and sign in with a wrong password. What still works, and what doesn't? (Try **Show**.)
2. Open `/auth/confirm?token_hash=abc&type=email`. Why does it say "isn't complete"? Find the rule in `lib/validation.ts`.
3. In `lib/accounts.ts`, set `SHORTEST_PASSWORD` to 12. How many places change by themselves? Which test complains? Put it back.
4. In `app/(account)/layout.tsx`, remove `min-w-0`, make the window narrow, and ask for a new password with a very long address. Put it back.
