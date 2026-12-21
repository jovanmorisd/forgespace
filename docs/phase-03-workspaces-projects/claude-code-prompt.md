# Phase 3: The Claude Code Prompt

```text
Build Phase 3 of ForgeSpace: workspaces, projects and account deletion, with strict data isolation.
Read CLAUDE.md and docs/00-project/decisions.md (ADR-004: membership table from day one).

CONTEXT
Supabase project settings: "Grant API access to new tables automatically" is OFF and
"Enable RLS on new tables" is ON. So every table needs explicit GRANTs and RLS policies.

DATABASE (one SQL migration file in supabase/migrations/, run in the SQL Editor)
- workspaces(id, name 1-100, owner_id → auth.users cascade, created_at)
- workspace_members(workspace_id, user_id, role 'owner', created_at), PK (workspace_id, user_id)
- projects(id, workspace_id → workspaces cascade, name 1-100, description ≤2000 default '', created_at)
- Index every column used in RLS checks.
- RLS: users read their own memberships; read workspaces they're members of; full CRUD on projects
  only in workspaces they're members of (UPDATE needs USING and WITH CHECK). No write policies
  on workspaces/members.
- Use (select auth.uid()) in policies. Use TO authenticated. Never user_metadata.
- Grants: authenticated → select on workspaces/members; select/insert/update/delete on projects. anon → nothing.
- Trigger on auth.users insert → private.handle_new_user() (security definer, search_path '') creates a
  "Personal" workspace + owner membership. Backfill existing users.
- public.delete_my_account(): security definer, search_path '', deletes only auth.uid(), raises if null.
  Revoke from public and anon; grant to authenticated.

TEST
supabase/tests/rls_isolation.sql: create two fake users, act as each with set role + request.jwt.claims,
prove the other can't read/update/delete/insert into their workspace or join it, anon can't read or call
delete_my_account, delete_my_account removes only the caller. Clean up. End with a PASSED message.

APP
- zod (pinned): lib/validation.ts with projectInput, projectId (uuid), deleteConfirmation (literal "DELETE").
- vitest (pinned) + "test" script; tests in lib/validation.test.ts.
- app/dashboard/actions.ts: createProject, deleteProject, deleteAccount. Each re-checks getClaims.
  Return { error } for form errors; refresh() after changes (read node_modules/next/dist/docs on refresh).
- app/dashboard/forms.tsx (client): useActionState forms with pending states, confirm() before deleting.
- Dashboard lists projects WITHOUT a workspace filter (RLS does it).
- Update the Privacy page: projects stored; delete button available.

DONE WHEN
lint, tests and build pass; the isolation test prints PASSED on dev; create/list/delete works locally.

DO NOT
Use the service_role/secret key. Add project editing, limits, or the Supabase CLI. Commit without asking.
```

## Lesson from this prompt

The **CONTEXT** line about the two Supabase settings matters a lot. Without it, an agent would assume tables
are reachable automatically, forget the GRANTs, and the app would mysteriously see no data.
