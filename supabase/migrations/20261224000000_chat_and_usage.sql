-- Phase 5: chats, their messages, and a log of every AI call.
-- Run once per Supabase project (dev AND prod) in the SQL Editor.

create table public.chats (
  id           uuid primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 100),
  -- What was used last, so the chat opens with the same choice. Deleting a key keeps the chat.
  api_key_id   uuid references public.api_keys (id) on delete set null,
  model        text not null check (char_length(model) between 1 and 200),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, workspace_id) -- needed by the messages table below
);
create index chats_workspace_id_idx on public.chats (workspace_id, updated_at desc);

-- One row per call to an AI provider, also when it was stopped or failed. Never the question, answer or key.
create table public.model_calls (
  id             bigint generated always as identity primary key,
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  provider       text not null check (provider in ('google', 'openai', 'anthropic', 'openai-compatible')),
  model          text not null check (char_length(model) between 1 and 200),
  status         text not null check (status in ('ok', 'stopped', 'failed')),
  error_code     int, -- the provider's HTTP status, like 429
  input_tokens   int check (input_tokens >= 0), -- empty when the provider didn't say
  output_tokens  int check (output_tokens >= 0),
  first_token_ms int check (first_token_ms >= 0),
  total_ms       int not null check (total_ms >= 0),
  created_at     timestamptz not null default now()
);
create index model_calls_workspace_id_idx on public.model_calls (workspace_id, id desc);

create table public.messages (
  id            bigint generated always as identity primary key, -- counts up, so it's also the order
  chat_id       uuid not null,
  workspace_id  uuid not null,
  role          text not null check (role in ('user', 'assistant')),
  content       text not null check (char_length(content) between 1 and 200000),
  model_call_id bigint references public.model_calls (id) on delete set null,
  created_at    timestamptz not null default now(),
  -- Both together: a message can only point at a chat in its own workspace.
  foreign key (chat_id, workspace_id) references public.chats (id, workspace_id) on delete cascade
);
create index messages_chat_id_idx on public.messages (chat_id, id);
create index messages_model_call_id_idx on public.messages (model_call_id);
create index chats_api_key_id_idx on public.chats (api_key_id);

-- ─── Lock 1: Row-Level Security ───────────────────────────────────────────

alter table public.chats       enable row level security;
alter table public.messages    enable row level security;
alter table public.model_calls enable row level security;

create policy "read chats in your workspaces" on public.chats
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "add chats to your workspaces" on public.chats
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "edit chats in your workspaces" on public.chats
  for update to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "delete chats in your workspaces" on public.chats
  for delete to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "read messages in your workspaces" on public.messages
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "add messages to your workspaces" on public.messages
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "read calls in your workspaces" on public.model_calls
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "add calls to your workspaces" on public.model_calls
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

-- ─── Lock 2: table access ─────────────────────────────────────────────────
-- Messages and calls are history: they can be added and read, never changed. Messages go when their chat goes.

grant select, insert, delete on public.chats to authenticated;
grant update (api_key_id, model, updated_at) on public.chats to authenticated;
grant select, insert on public.messages, public.model_calls to authenticated;
