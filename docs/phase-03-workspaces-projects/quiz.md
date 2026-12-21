# Phase 3: Review & Quiz

## Code review notes

| Area | Verdict |
|---|---|
| Correctness | Lint, 7 unit tests and build pass. The SQL isolation test passes on dev. |
| Security | Two locks (grants + RLS) on every table; anon gets nothing; UPDATE has `with check`; no `user_metadata` in rules; `security definer` functions do one fixed thing, use `search_path = ''`, and are revoked from anon; helper function in the unexposed `private` schema; no service key anywhere. |
| Input | Zod on every Server Action, plus database `check` constraints as a backup. |
| Data loss | Deleting a project asks for confirmation; deleting the account needs `DELETE` typed. |
| Cost | Tiny rows; dashboard queries use indexes. Project count limits come in Phase 7. |
| Left for later | Editing projects (Phase 6–7). The Supabase CLI and generated TypeScript types (when migrations grow). |

---

## Self-check

<details><summary>1. What does <code>on delete cascade</code> do?</summary>

When the "parent" row is deleted, the rows pointing at it are deleted too. One account delete removes the workspace, memberships and projects.
</details>

<details><summary>2. Why does the database need RLS if our code already checks who's signed in?</summary>

Our publishable key is public. Anyone can send queries directly to Supabase and skip our code entirely. Only the database can enforce rules on those.
</details>

<details><summary>3. What's the difference between a GRANT and an RLS policy?</summary>

A GRANT decides whether a role can touch a table at all. An RLS policy decides which rows it can see or change.
</details>

<details><summary>4. Why does the update policy need both <code>using</code> and <code>with check</code>?</summary>

`using` limits which rows you can change; `with check` limits what they may look like afterwards. Without it, you could move your project into someone else's workspace.
</details>

<details><summary>5. Why can't users insert into <code>workspace_members</code>?</summary>

Otherwise anyone could add themselves to someone else's workspace. Only the signup trigger creates memberships.
</details>

<details><summary>6. What makes <code>security definer</code> dangerous, and how did we make it safe?</summary>

It runs with the owner's powerful rights. We made it do one fixed thing (delete only the caller), set `search_path = ''`, and revoked it from anon.
</details>

<details><summary>7. Why doesn't the dashboard query say <code>where workspace_id = …</code>?</summary>

RLS adds that filter automatically. A filter we never write can never be forgotten.
</details>

<details><summary>8. What's the difference between Zod's <code>parse</code> and <code>safeParse</code>?</summary>

`parse` throws an error on bad input; `safeParse` returns `{ success: false, error }` so you can show a message.
</details>

<details><summary>9. The form has <code>maxLength={100}</code>. Why check the length on the server too?</summary>

Anyone can edit the HTML or send requests without the form. The browser is never trusted.
</details>

<details><summary>10. In <code>const [state, action, pending] = useActionState(...)</code>, what is <code>pending</code> for?</summary>

It's `true` while the server is working. We use it to show "Creating…" and disable the button to prevent double submits.
</details>

<details><summary>11. Someone names a project <code>&lt;script&gt;alert(1)&lt;/script&gt;</code>. What happens?</summary>

Nothing bad. React escapes text, so it's displayed as plain characters and never runs.
</details>

<details><summary>12. Why does the isolation test create fake users instead of using real ones?</summary>

It can test every attack safely and repeatably, then delete them without touching real data.
</details>

**Got 10 or more right?** Tick Phase 3 in `docs/00-project/learning-progress.md`.
