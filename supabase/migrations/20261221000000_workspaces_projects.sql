-- Phase 3: workspaces, membership, projects, account deletion.
-- Run once per Supabase project (dev and prod) in the SQL Editor.

-- ─── Tables ───────────────────────────────────────────────────────────────

create table public.workspaces (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 100),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Who belongs to which workspace. Solo for now (one owner each); teams later need no data migration (ADR-004).
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null default 'owner' check (role in ('owner')),
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_id_idx on public.workspace_members (user_id);

create table public.projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 100),
  description  text not null default '' check (char_length(description) <= 2000),
  created_at   timestamptz not null default now()
);
create index projects_workspace_id_idx on public.projects (workspace_id);

-- ─── Lock 1: Row-Level Security (which rows each user sees) ───────────────

alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects          enable row level security;

create policy "read own memberships" on public.workspace_members
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "read workspaces you belong to" on public.workspaces
  for select to authenticated
  using (id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "read projects in your workspaces" on public.projects
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "add projects to your workspaces" on public.projects
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "edit projects in your workspaces" on public.projects
  for update to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "delete projects in your workspaces" on public.projects
  for delete to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

-- ─── Lock 2: table access (which tables signed-in users can reach at all) ─
-- Workspaces and memberships are read-only for users: only the database itself creates them.

grant select on public.workspaces, public.workspace_members to authenticated;
grant select, insert, update, delete on public.projects to authenticated;

-- ─── New user → personal workspace ────────────────────────────────────────
-- Lives in "private", a schema the Data API doesn't expose, so nobody can call it directly.

create schema if not exists private;

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_workspace_id uuid;
begin
  insert into public.workspaces (name, owner_id) values ('Personal', new.id)
  returning id into new_workspace_id;
  insert into public.workspace_members (workspace_id, user_id, role) values (new_workspace_id, new.id, 'owner');
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Users who signed up before this migration get their workspace now.
do $$
declare
  u record;
  new_workspace_id uuid;
begin
  for u in select id from auth.users where id not in (select user_id from public.workspace_members) loop
    insert into public.workspaces (name, owner_id) values ('Personal', u.id) returning id into new_workspace_id;
    insert into public.workspace_members (workspace_id, user_id, role) values (new_workspace_id, u.id, 'owner');
  end loop;
end;
$$;

-- ─── "Delete my account" ──────────────────────────────────────────────────
-- Runs with extra rights (security definer) because users can't delete from auth.users themselves,
-- but it only ever deletes the caller. Cascades remove their workspace, memberships and projects.

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
