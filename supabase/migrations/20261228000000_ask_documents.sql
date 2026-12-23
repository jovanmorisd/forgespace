-- Phase 9: ask questions about a project's documents. Answers remember the passages they name.
-- Run once per Supabase project (dev AND prod) in the SQL Editor.

-- A chat can belong to a project: then its questions are about that project's documents. It goes when the project goes.
-- Both columns together: a chat can only point at a project in its own workspace.
alter table public.chats
  add column project_id uuid,
  add foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade;
create index chats_project_id_idx on public.chats (project_id);

-- The passages an answer names: [{"number": 2, "name": "manual.pdf", "page": 12, "text": "..."}]. Empty for normal chats.
-- It's a copy, so an old answer can still be checked after its document was deleted.
alter table public.messages
  add column sources jsonb check (jsonb_typeof(sources) = 'array' and char_length(sources::text) <= 50000);

-- The passages whose meaning is closest to a question. `question` is its embedding, made by the same model as the documents'.
-- Runs with the caller's own rights, so RLS applies: nobody can search someone else's documents.
-- shortcut: compares the question with every piece, which takes about 30 ms for the 3000 a user can have. Add an index if that limit grows.
create function public.search_documents(in_project uuid, with_model text, question extensions.halfvec)
returns table (id bigint, name text, page int, content text)
language sql
stable
set search_path = ''
as $$
  select piece.id, doc.name, piece.page, piece.content
  from public.documents as doc
  join public.document_chunks as piece on piece.document_id = doc.id
  where doc.project_id = in_project and doc.model = with_model
    and extensions.vector_dims(piece.embedding) = extensions.vector_dims(question) -- others can't be compared
  order by piece.embedding operator(extensions.<=>) question
  limit 8;
$$;
revoke execute on function public.search_documents(uuid, text, extensions.halfvec) from public, anon;
grant execute on function public.search_documents(uuid, text, extensions.halfvec) to authenticated;

-- Same as in Phase 8, plus the passages kept with answers.
create or replace function private.saved_bytes(ws uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce((select sum(pg_column_size(content) + coalesce(pg_column_size(sources), 0)) from public.messages where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(content) + pg_column_size(notes)) from public.plans where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(content) + coalesce(pg_column_size(embedding), 0)) from public.document_chunks where workspace_id = ws), 0);
$$;
