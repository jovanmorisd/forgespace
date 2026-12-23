-- Phase 10: the limits also hold when many things are added at the same moment, and tasks count toward the 10 MB.
-- Run once per Supabase project (dev AND prod) in the SQL Editor.

-- ─── Limits ───────────────────────────────────────────────────────────────
-- Two requests at the same moment can't see each other's new rows yet, so both could fit under a limit that
-- together they break. Now the second one waits until the first is saved, and then counts again.
-- "pg_advisory_xact_lock" is that waiting line: one per workspace, gone by itself when the request is done.

create or replace function private.limit_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
  n bigint;
begin
  for ws in select distinct workspace_id from added order by workspace_id loop
    perform pg_advisory_xact_lock(hashtextextended(ws::text, 0));
    execute format('select count(*) from public.%I where workspace_id = $1', tg_table_name) into n using ws;
    if n > tg_argv[0]::int then
      raise sqlstate 'PT429' using message = format('You can have at most %s %s. Delete some you no longer need first.', tg_argv[0], tg_argv[1]);
    end if;
  end loop;
  return null;
end;
$$;

create or replace function private.limit_bytes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
begin
  for ws in select distinct workspace_id from added order by workspace_id loop
    perform pg_advisory_xact_lock(hashtextextended(ws::text, 0));
    if private.saved_bytes(ws) > 11000000 then
      raise sqlstate 'PT429' using message = 'Your chats, plans and documents take up all of your 10 MB. Delete some old ones first.';
    end if;
  end loop;
  return null;
end;
$$;

-- Same as in Phase 9, plus the tasks on the boards.
create or replace function private.saved_bytes(ws uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce((select sum(pg_column_size(content) + coalesce(pg_column_size(sources), 0)) from public.messages where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(content) + pg_column_size(notes)) from public.plans where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(content) + coalesce(pg_column_size(embedding), 0)) from public.document_chunks where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(step) + pg_column_size(title) + pg_column_size(detail)) from public.tasks where workspace_id = ws), 0);
$$;
create trigger limit_bytes after insert on public.tasks referencing new table as added
  for each statement execute function private.limit_bytes();

-- ─── Staying awake ────────────────────────────────────────────────────────
-- Supabase pauses free projects that hardly get used for a week. Our website asks for the time every four hours.
-- It's the only thing signed-out visitors may do in the database, and it tells them nothing.

create function public.keep_awake()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now(); $$;
revoke execute on function public.keep_awake() from public;
grant execute on function public.keep_awake() to anon;
