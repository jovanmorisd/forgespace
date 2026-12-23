-- Phase 4: api_keys, the BYOK key vault.
-- Run once per Supabase project (dev AND prod) in the SQL Editor.

create table public.api_keys (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  provider      text not null check (provider in ('google', 'openai', 'anthropic', 'openai-compatible')),
  base_url      text check (char_length(base_url) <= 300),
  -- Encrypted by our server before it gets here (lib/crypto.ts). The database never sees a real key.
  encrypted_key text not null check (char_length(encrypted_key) <= 2000),
  last_four     text not null check (char_length(last_four) <= 4),
  created_at    timestamptz not null default now(),
  -- Only custom servers have an address. The other providers' addresses are fixed in our code.
  check ((provider = 'openai-compatible') = (base_url is not null))
);
create index api_keys_workspace_id_idx on public.api_keys (workspace_id);

-- ─── Lock 1: Row-Level Security ───────────────────────────────────────────

alter table public.api_keys enable row level security;

create policy "read keys in your workspaces" on public.api_keys
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "add keys to your workspaces" on public.api_keys
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "delete keys in your workspaces" on public.api_keys
  for delete to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

-- ─── Lock 2: table access ─────────────────────────────────────────────────
-- No "update" on purpose: a saved key can never be pointed at a different address. Delete it and add a new one.

grant select, insert, delete on public.api_keys to authenticated;
