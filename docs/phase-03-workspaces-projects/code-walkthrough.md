# Phase 3: Code Walkthrough

## New and changed files

```
ForgeSpace/
├── supabase/
│   ├── migrations/20261221000000_workspaces_projects.sql   ← NEW: the database changes
│   └── tests/rls_isolation.sql                             ← NEW: proves data isolation
├── lib/
│   ├── validation.ts          ← NEW: Zod rules
│   └── validation.test.ts     ← NEW: 7 tests
├── app/
│   ├── dashboard/
│   │   ├── actions.ts         ← NEW: create/delete project, delete account
│   │   ├── forms.tsx          ← NEW: the three forms (Client Components)
│   │   └── page.tsx           ← CHANGED: projects list + forms
│   ├── privacy/page.tsx       ← CHANGED: mentions projects and deletion
│   └── page.tsx               ← CHANGED: "phase 3 of 10"
└── package.json               ← CHANGED: "test" script, zod, vitest
```

---

## The migration, section by section

**Tables.** Three tables: `workspaces`, `workspace_members`, `projects`. The `check (...)` parts are limits the
database enforces even if our code has a bug. `workspace_members` has a **composite primary key**
`(workspace_id, user_id)`: the same person can't be added to the same workspace twice.

**Indexes.** `create index … on projects (workspace_id)` is like a book's index: finding "all projects in
workspace X" doesn't need to read every row. Every RLS check uses these columns, so they need to be fast.

**RLS policies.** Explained in learn.md §4. Notice there are **no** insert/update/delete policies on
`workspaces` or `workspace_members`: users can only read them.

**Grants.** learn.md §5.

**`private.handle_new_user()` + trigger.** Creates "Personal" + the owner membership for every new user.
`returning id into new_workspace_id` grabs the new workspace's ID so the membership can point at it.

**Backfill `do $$ … $$`.** A one-time loop for users who signed up **before** this migration (you!).

**`public.delete_my_account()`.** learn.md §7. It lives in `public` because the app calls it through the API (`rpc`).

---

## `lib/validation.ts`

```ts
name: z.string("Give your project a name.").trim().min(1, "...").max(100, "..."),
```
- `z.string("…")`: the message if it's not text at all (e.g. the field is missing → `null`).
- `.trim()` removes spaces at the start and end **before** checking length, so `"   "` counts as empty.

```ts
export const projectId = z.uuid("That project doesn't exist.");
```
The delete button sends a project ID. We check it's a real UUID shape before it goes anywhere near the database.

```ts
export const deleteConfirmation = z.literal("DELETE", "...");
```
`literal` = must be exactly this value.

---

## `app/dashboard/actions.ts`

```ts
async function signedInClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");
  return supabase;
}
```
Every action starts here. Server Actions are **public endpoints**: anyone can call them, from anywhere, so each
one checks who's calling. (RLS would block a stranger anyway; this is the second layer.)

**`createProject`**
1. Zod-check the form → on failure, return `{ error }` (shown under the form).
2. Find the user's workspace. RLS only returns **their own** memberships, so `limit(1)` is safe.
3. Insert the project. RLS's `with check` blocks any workspace that isn't theirs.
4. `refresh()` tells the browser to re-render the page with the new list.

**`deleteProject`** checks the ID, then deletes. For someone else's project, RLS makes it delete **0 rows**.
It doesn't fail loudly, so it doesn't reveal whether that project exists.

**`deleteAccount`**
1. Must type exactly `DELETE`.
2. `supabase.rpc("delete_my_account")` calls the database function.
3. `signOut({ scope: "local" })` only clears the cookies in this browser. The sessions on the server were
   already removed together with the user.
4. `redirect("/")`.

---

## `lib/log.ts`

```ts
export function logDbError(where: string, error: { code?: string; message: string }) {
  console.error(`[db] ${where}: ${error.code ?? "?"} ${error.message}`);
}
```
Users see a friendly message, and **we** see the real cause in Vercel → Logs. We log only the error code and
message, never what the user typed, and never keys or tokens. Logs are data too, and they must not leak.
Added after the "workspace wasn't found" bug (see README → Troubleshooting).

## `app/dashboard/forms.tsx`

`"use client"`, because these forms need `useActionState` (state + pending) and `confirm()` (a browser pop-up).

```tsx
<form action={deleteProject} onSubmit={(e) => { if (!confirm(`Delete "${name}"?`)) e.preventDefault(); }}>
```
`onSubmit` runs first in the browser. If you click **Cancel**, `preventDefault()` stops the form, so the server
is never called.

`role="alert"` on error messages makes screen readers announce them.

---

## `app/dashboard/page.tsx`

```ts
const { data: rows } = await supabase.from("projects").select("id, name, description, created_at")
  .order("created_at", { ascending: false });
```
**No `where workspace_id = …` filter.** RLS adds it automatically, and that's deliberate: a filter we never
write is a filter we can never forget.

```tsx
className="… break-words whitespace-pre-line …"
```
Long words wrap instead of breaking the layout, and line breaks in descriptions are kept.

React escapes text automatically, so a project named `<script>alert(1)</script>` shows up as plain text and
never runs. That protection against "XSS" attacks comes for free.
