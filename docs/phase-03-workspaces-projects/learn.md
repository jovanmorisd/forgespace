# Phase 3: Learn

## 1. A database table is a spreadsheet with strict rules

| id | name | description | workspace_id | created_at |
|---|---|---|---|---|
| 6f1c… | Recipe app | Share recipes | a91b… | 2026-12-21 |

- **Columns** have a type (`text`, `uuid`, `timestamptz`) and rules (`not null`, max length).
- **Rows** are the actual records.
- **SQL** is the language for talking to the database:
  ```sql
  select name from projects where workspace_id = 'a91b…';   -- read
  insert into projects (workspace_id, name) values ('a91b…', 'Recipe app');  -- add
  delete from projects where id = '6f1c…';                  -- remove
  ```

## 2. Keys: how tables point at each other

- **Primary key** (`id uuid primary key`): each row's unique ID. A **UUID** is a random 128-bit ID like
  `6f1c2a3e-1b2c-4d5e-8f90-123456789abc`. It's practically impossible to guess.
- **Foreign key** (`workspace_id … references workspaces (id)`): "this project belongs to that workspace". The
  database refuses a project pointing at a workspace that doesn't exist.
- **`on delete cascade`**: when the workspace is deleted, its projects are deleted automatically. That's how
  "Delete my account" removes everything with **one** delete: user → workspace → memberships → projects.

## 3. Why workspaces at all, if it's just one user?

```
user ──belongs to──▶ workspace ──contains──▶ projects
```
Projects belong to a **workspace**, not directly to a user. Today every workspace has exactly one member. When
teams come, a workspace simply gets more members, and no data has to move. That's ADR-004.

## 4. Row-Level Security (RLS): the database's own bouncer

Our app talks to the database with a **public** key (the publishable key). Anyone could copy it from the
browser and send their own queries. So the **database itself** must decide what each person may see.

A **policy** is a rule attached to a table:
```sql
create policy "read projects in your workspaces" on public.projects
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
```
Read it as: *signed-in users may **select** a project only if its workspace is one they're a member of.*
- `auth.uid()` = the ID of the person making the request, taken from their **verified** login token.
- `using (...)` = which existing rows you may see, update or delete.
- `with check (...)` = what new or changed rows are allowed to look like. Without it on `update`, someone could
  move their project **into another workspace**.
- No policy for an action = that action is **denied**. Workspaces have no insert policy, so users can't create
  workspaces or memberships by hand; only our trigger can.

> RLS turns "we hope the code always filters correctly" into "the database guarantees it".

## 5. Grants: the first lock

RLS decides **which rows**. **Grants** decide **which tables** a role can touch at all:
```sql
grant select on public.workspaces to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
```
- `anon` (signed-out visitors) gets **nothing**.
- `authenticated` can only **read** workspaces and memberships, and has full access to projects (filtered by RLS).

Because you turned **off** "Grant API access to new tables automatically", a table we forget to grant is simply
unreachable. Forgetting fails safe.

## 6. Triggers: "when X happens, also do Y"

```sql
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();
```
Whenever Supabase adds a new user, the database runs our function and creates their workspace and membership.
It's guaranteed: there's no code path where a user ends up without a workspace.

## 7. `security definer`: borrowing the owner's rights (carefully!)

Normally a function runs with **the caller's** rights. `security definer` makes it run with **the function
owner's** rights. That's powerful and dangerous, so we:
- use it only where needed (users can't delete from `auth.users` themselves),
- make the function do **one fixed thing** (`delete_my_account` deletes **only** `auth.uid()`),
- set `search_path = ''` so nobody can trick it into using a fake table with the same name,
- `revoke` it from `anon`, so only signed-in users can call it,
- put helper-only functions in the `private` schema, which the API doesn't expose.

## 8. Zod: checking input at the door

```ts
const projectInput = z.object({
  name: z.string().trim().min(1, "Give your project a name.").max(100),
  description: z.string().trim().max(2000).default(""),
});
const result = projectInput.safeParse({ name: formData.get("name") });
if (!result.success) return { error: result.error.issues[0].message };
```
- `parse` throws on bad input; `safeParse` returns `{ success, data, error }` instead, so nothing crashes.
- **Never trust the browser.** The `maxLength` in the HTML form is just for convenience, since anyone can bypass it.
  The server checks with Zod, and the database checks again (`check (char_length(name) between 1 and 100)`).
  That's three layers.

## 9. JavaScript/React: forms that remember things (`useActionState`)

```tsx
const [state, action, pending] = useActionState(createProject, undefined);
```
- `action` goes on the `<form>`. When it's submitted, React calls our Server Action.
- `state` = what the action returned last time, e.g. `{ error: "Give your project a name." }`.
- `pending` = `true` while waiting, used to show "Creating…" and disable the button so people can't double-click.

### Array destructuring
```js
const [a, b, c] = ["x", "y", "z"];   // a = "x", b = "y", c = "z"
```
Same idea as object destructuring (Phase 2), but by **position** instead of by name.

### Conditional rendering
```tsx
{state?.error && <p>{state.error}</p>}          // show only if there's an error
{projects?.length ? <ul>…</ul> : <p>No projects yet.</p>}   // one or the other
```

## 10. Automated tests

```ts
it("rejects a blank name", () => {
  expect(projectInput.safeParse({ name: "   " }).success).toBe(false);
});
```
A test is code that checks other code. `npm test` runs all of them in under a second. When we change the rules
later, the tests immediately tell us if something broke. We test the **validation** in JavaScript (Vitest) and
the **security rules** in SQL (`rls_isolation.sql`).
