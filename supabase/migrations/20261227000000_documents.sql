-- Phase 8: documents, split into pieces, each with an embedding (a list of numbers that says what the text is about).
-- Run once per Supabase project (dev AND prod) in the SQL Editor.

create extension if not exists vector with schema extensions;

-- ─── Tables ───────────────────────────────────────────────────────────────
-- The PDF itself is never stored, only its text.

create table public.documents (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null,
  workspace_id uuid not null,
  name         text not null check (char_length(name) between 1 and 200),
  pages        int not null check (pages between 1 and 10000),
  pieces       int not null check (pieces between 1 and 1000),
  -- Every piece is indexed with this key and model. Embeddings of different models can't be compared.
  api_key_id   uuid references public.api_keys (id) on delete set null,
  model        text not null check (char_length(model) between 1 and 200),
  created_at   timestamptz not null default now(),
  unique (id, workspace_id), -- needed by the pieces below
  -- Both together: a document can only point at a project in its own workspace.
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade
);
create index documents_project_id_idx on public.documents (project_id, created_at desc);
create index documents_workspace_id_idx on public.documents (workspace_id);
create index documents_api_key_id_idx on public.documents (api_key_id);

create table public.document_chunks (
  id           bigint generated always as identity primary key, -- counts up in the order of the text
  document_id  uuid not null,
  workspace_id uuid not null,
  page         int not null check (page >= 1),
  content      text not null check (char_length(content) between 1 and 2000),
  -- Empty until indexed. halfvec stores 2 bytes per number, half of what vector needs. The length depends on the model.
  embedding    extensions.halfvec check (extensions.vector_dims(embedding) <= 4096),
  foreign key (document_id, workspace_id) references public.documents (id, workspace_id) on delete cascade
);
create index document_chunks_document_id_idx on public.document_chunks (document_id, id);
create index document_chunks_workspace_id_idx on public.document_chunks (workspace_id);

-- ─── Lock 1: Row-Level Security ───────────────────────────────────────────

alter table public.documents       enable row level security;
alter table public.document_chunks enable row level security;

create policy "read documents in your workspaces" on public.documents
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "add documents to your workspaces" on public.documents
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "delete documents in your workspaces" on public.documents
  for delete to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

create policy "read pieces in your workspaces" on public.document_chunks
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "add pieces to your workspaces" on public.document_chunks
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "index pieces in your workspaces" on public.document_chunks
  for update to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

-- ─── Lock 2: table access ─────────────────────────────────────────────────
-- Pieces never change, they only get their embedding. They go when their document goes.

grant select, insert, delete on public.documents to authenticated;
grant select, insert on public.document_chunks to authenticated;
grant update (embedding) on public.document_chunks to authenticated;

-- ─── Adding and indexing ──────────────────────────────────────────────────
-- Both run with the caller's own rights, so RLS applies.

-- Saves a document with all its pieces, or nothing at all. `chunks` looks like [{"page": 1, "content": "..."}].
create function public.add_document(to_project uuid, doc_name text, page_count int, with_key uuid, embedding_model text, chunks jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  doc public.documents;
begin
  insert into public.documents (project_id, workspace_id, name, pages, pieces, api_key_id, model)
  select id, workspace_id, doc_name, page_count, jsonb_array_length(chunks), with_key, embedding_model
  from public.projects where id = to_project
  returning * into doc;
  if doc.id is null then
    raise exception 'This project does not exist';
  end if;

  insert into public.document_chunks (document_id, workspace_id, page, content)
  select doc.id, doc.workspace_id, (chunk ->> 'page')::int, chunk ->> 'content'
  from jsonb_array_elements(chunks) with ordinality as list (chunk, number)
  order by number;
  return doc.id;
end;
$$;

-- Stores embeddings, [{"id": 1, "embedding": [0.1, ...]}], and returns how many pieces are still waiting.
create function public.save_embeddings(of_document uuid, vectors jsonb)
returns int
language plpgsql
set search_path = ''
as $$
begin
  update public.document_chunks as piece
  set embedding = (item ->> 'embedding')::extensions.halfvec
  from jsonb_array_elements(vectors) as list (item)
  where piece.id = (item ->> 'id')::bigint and piece.document_id = of_document and piece.embedding is null;

  -- Some servers quietly switch to another model. Searching such a mix would give nonsense.
  if (select count(distinct extensions.vector_dims(embedding)) from public.document_chunks where document_id = of_document) > 1 then
    raise sqlstate 'PT429' using message = 'This server now answers with another model than before. Delete the document and add it again.';
  end if;
  return (select count(*) from public.document_chunks where document_id = of_document and embedding is null);
end;
$$;

revoke execute on function public.add_document(uuid, text, int, uuid, text, jsonb) from public, anon;
revoke execute on function public.save_embeddings(uuid, jsonb) from public, anon;
grant execute on function public.add_document(uuid, text, int, uuid, text, jsonb) to authenticated;
grant execute on function public.save_embeddings(uuid, jsonb) to authenticated;

-- ─── Limits ───────────────────────────────────────────────────────────────
-- Same idea as in Phase 7. Documents share the 10 MB with chats and plans, so one user still can't take more than before.

create trigger limit_documents after insert on public.documents referencing new table as added
  for each statement execute function private.limit_rows('100', 'documents');
create trigger limit_document_chunks after insert on public.document_chunks referencing new table as added
  for each statement execute function private.limit_rows('3000', 'pieces of documents');

create or replace function private.saved_bytes(ws uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce((select sum(pg_column_size(content)) from public.messages where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(content) + pg_column_size(notes)) from public.plans where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(content) + coalesce(pg_column_size(embedding), 0)) from public.document_chunks where workspace_id = ws), 0);
$$;

create trigger limit_bytes after insert on public.document_chunks referencing new table as added
  for each statement execute function private.limit_bytes();
create trigger limit_bytes_indexed after update on public.document_chunks referencing new table as added
  for each statement execute function private.limit_bytes();

-- The two functions below are the same as in Phase 7, only their message now mentions documents.
create or replace function private.limit_bytes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from (select distinct workspace_id from added) as a where private.saved_bytes(a.workspace_id) > 11000000) then
    raise sqlstate 'PT429' using message = 'Your chats, plans and documents take up all of your 10 MB. Delete some old ones first.';
  end if;
  return null;
end;
$$;

create or replace function public.count_ai_request(will_save boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  counted private.ai_requests;
begin
  if me is null then
    raise exception 'Not signed in';
  end if;

  insert into private.ai_requests as so_far (user_id, minute, in_minute, day, in_day)
  values (me, date_trunc('minute', now()), 1, (now() at time zone 'utc')::date, 1)
  on conflict (user_id) do update set
    minute    = excluded.minute,
    in_minute = case when so_far.minute = excluded.minute then so_far.in_minute + 1 else 1 end,
    day       = excluded.day,
    in_day    = case when so_far.day = excluded.day then so_far.in_day + 1 else 1 end
  returning * into counted;

  -- Raising an error undoes the counting above, so the count stays at the limit until the minute or day is over.
  if counted.in_day > 300 then
    raise sqlstate 'PT429' using message = 'You''ve used all 300 AI requests for today. The count starts again at midnight UTC.';
  elsif counted.in_minute > 20 then
    raise sqlstate 'PT429' using message = 'That was a lot at once: 20 AI requests in a minute. Wait a minute, then try again.';
  elsif will_save and (select sum(private.saved_bytes(workspace_id)) from public.workspace_members where user_id = me) > 10000000 then
    raise sqlstate 'PT429' using message = 'Your chats, plans and documents take up all of your 10 MB. Delete some old ones first.';
  end if;
end;
$$;
