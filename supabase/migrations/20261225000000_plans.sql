-- Phase 6: AI-made project plans.
-- Run once per Supabase project (dev AND prod) in the SQL Editor.

alter table public.projects add unique (id, workspace_id); -- needed by the plans table below

-- Which key a call used, so the next form can start with the same choice. Deleting a key keeps the log.
alter table public.model_calls add column api_key_id uuid references public.api_keys (id) on delete set null;
create index model_calls_api_key_id_idx on public.model_calls (api_key_id);

create table public.plans (
  id            bigint generated always as identity primary key, -- counts up, so the highest is the newest
  project_id    uuid not null,
  workspace_id  uuid not null,
  notes         text not null default '' check (char_length(notes) <= 2000), -- what the user asked to consider
  -- The plan itself. lib/plan.ts knows its shape; the database only makes sure it isn't something huge.
  content       jsonb not null check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 200000),
  model_call_id bigint references public.model_calls (id) on delete set null,
  created_at    timestamptz not null default now(),
  -- Both together: a plan can only point at a project in its own workspace.
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade
);
create index plans_project_id_idx on public.plans (project_id, id desc);
create index plans_model_call_id_idx on public.plans (model_call_id);

-- ─── Lock 1: Row-Level Security ───────────────────────────────────────────

alter table public.plans enable row level security;

create policy "read plans in your workspaces" on public.plans
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "add plans to your workspaces" on public.plans
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "delete plans in your workspaces" on public.plans
  for delete to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

-- ─── Lock 2: table access ─────────────────────────────────────────────────
-- No "update" on purpose: a new plan is a new row, so the AI can never overwrite an earlier one.

grant select, insert, delete on public.plans to authenticated;
