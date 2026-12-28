-- Phase 15: a project can point at its code on GitHub.
-- Run once per Supabase project (dev AND prod) in the SQL Editor, before the new pages go live.

-- Only "owner/name" of public repos. The code itself is never stored: the browser reads it from GitHub.
create table public.project_repos (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null,
  workspace_id uuid not null,
  repo         text not null check (repo ~ '^[A-Za-z0-9_-]{1,100}/[A-Za-z0-9_.-]{1,100}$' and repo !~ '/\.{1,2}$'),
  created_at   timestamptz not null default now(),
  -- Both together: a repo can only belong to a project in its own workspace.
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade
);
create unique index project_repos_once_idx on public.project_repos (project_id, lower(repo)); -- GitHub ignores capital letters too
create index project_repos_project_id_idx on public.project_repos (project_id, workspace_id);
create index project_repos_workspace_id_idx on public.project_repos (workspace_id);

alter table public.project_repos enable row level security;

create policy "read repos in your workspaces" on public.project_repos
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "add repos to your workspaces" on public.project_repos
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "remove repos in your workspaces" on public.project_repos
  for delete to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

grant select, insert, delete on public.project_repos to authenticated;

create trigger limit_project_repos after insert on public.project_repos referencing new table as added
  for each statement execute function private.limit_rows('200', 'GitHub repos');

-- An early version of this file had room for one repo only, in a column of "projects". If a database has it, take the
-- links along. If not, these three lines do nothing.
alter table public.projects add column if not exists repo text;
insert into public.project_repos (project_id, workspace_id, repo) select id, workspace_id, repo from public.projects where repo is not null;
alter table public.projects drop column repo;
