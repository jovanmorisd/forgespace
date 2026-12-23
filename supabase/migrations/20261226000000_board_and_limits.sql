-- Phase 7: a task board for approved plans, and limits per user.
-- Run once per Supabase project (dev AND prod) in the SQL Editor.

-- ─── Tasks ────────────────────────────────────────────────────────────────

create table public.tasks (
  id           bigint generated always as identity primary key, -- counts up in the order of the plan
  project_id   uuid not null,
  workspace_id uuid not null,
  plan_id      bigint references public.plans (id) on delete set null, -- deleting the plan keeps the board
  step         text not null check (char_length(step) <= 300),
  title        text not null check (char_length(title) between 1 and 300),
  detail       text not null check (char_length(detail) <= 2000),
  size         text not null check (size in ('small', 'medium', 'large')),
  status       text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  -- Both together: a task can only point at a project in its own workspace.
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade
);
create index tasks_project_id_idx on public.tasks (project_id, id);
create index tasks_workspace_id_idx on public.tasks (workspace_id);
create index tasks_plan_id_idx on public.tasks (plan_id);

alter table public.tasks enable row level security;

create policy "read tasks in your workspaces" on public.tasks
  for select to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "add tasks to your workspaces" on public.tasks
  for insert to authenticated
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "edit tasks in your workspaces" on public.tasks
  for update to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())))
  with check (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));
create policy "delete tasks in your workspaces" on public.tasks
  for delete to authenticated
  using (workspace_id in (select workspace_id from public.workspace_members where user_id = (select auth.uid())));

grant select, insert, delete on public.tasks to authenticated;
grant update (status) on public.tasks to authenticated; -- the board only moves tasks. Their text comes from the plan.

-- ─── Approving a plan ─────────────────────────────────────────────────────
-- Puts a plan's tasks on the project's board, all or nothing. Runs with the caller's own rights, so RLS applies.
-- A task that was already on the board under the same title keeps its place, so approving an edited plan loses no progress.

create function public.approve_plan(id_of_plan bigint)
returns void
language plpgsql
set search_path = ''
as $$
declare
  plan public.plans;
  places jsonb;
begin
  select * into plan from public.plans where id = id_of_plan;
  if not found then
    raise exception 'This plan does not exist';
  end if;
  perform 1 from public.projects where id = plan.project_id for update; -- two clicks at once wait for each other

  -- If a title is there twice, the least finished one counts: better to do something twice than to skip it.
  select jsonb_object_agg(title, status order by array_position(array['done', 'doing', 'todo'], status))
  into places from public.tasks where project_id = plan.project_id;
  delete from public.tasks where project_id = plan.project_id;

  insert into public.tasks (project_id, workspace_id, plan_id, step, title, detail, size, status)
  select plan.project_id, plan.workspace_id, plan.id,
         left(format('Step %s: %s', steps.number, steps.step ->> 'title'), 300),
         left(tasks.task ->> 'title', 300),
         left(coalesce(tasks.task ->> 'detail', ''), 2000),
         coalesce(tasks.task ->> 'size', 'medium'),
         coalesce(places ->> left(tasks.task ->> 'title', 300), 'todo')
  from jsonb_array_elements(plan.content -> 'milestones') with ordinality as steps (step, number),
       jsonb_array_elements(steps.step -> 'tasks') with ordinality as tasks (task, number)
  order by steps.number, tasks.number;
end;
$$;
revoke execute on function public.approve_plan(bigint) from public, anon;
grant execute on function public.approve_plan(bigint) to authenticated;

-- ─── Limits ───────────────────────────────────────────────────────────────
-- Everyone shares the free plans of Supabase and Vercel. The limits live here and not in our code, because
-- signed-in users can also reach the database directly. Error PT429 means: this message is meant for the user.

-- How many rows of a kind a workspace may have. Checked after adding, so adding many at once is counted too.
create function private.limit_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
  n bigint;
begin
  for ws in select distinct workspace_id from added loop
    execute format('select count(*) from public.%I where workspace_id = $1', tg_table_name) into n using ws;
    if n > tg_argv[0]::int then
      raise sqlstate 'PT429' using message = format('You can have at most %s %s. Delete some you no longer need first.', tg_argv[0], tg_argv[1]);
    end if;
  end loop;
  return null;
end;
$$;

create trigger limit_projects after insert on public.projects referencing new table as added
  for each statement execute function private.limit_rows('50', 'projects');
create trigger limit_api_keys after insert on public.api_keys referencing new table as added
  for each statement execute function private.limit_rows('20', 'AI keys');
create trigger limit_chats after insert on public.chats referencing new table as added
  for each statement execute function private.limit_rows('1000', 'chats');
create trigger limit_plans after insert on public.plans referencing new table as added
  for each statement execute function private.limit_rows('500', 'plans');
create trigger limit_tasks after insert on public.tasks referencing new table as added
  for each statement execute function private.limit_rows('2000', 'tasks on your boards');

-- Chats and plans are the big things. Together they may take 10 MB per workspace.
create index messages_workspace_id_idx on public.messages (workspace_id);
create index plans_workspace_id_idx on public.plans (workspace_id);

create function private.saved_bytes(ws uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce((select sum(pg_column_size(content)) from public.messages where workspace_id = ws), 0)
       + coalesce((select sum(pg_column_size(content) + pg_column_size(notes)) from public.plans where workspace_id = ws), 0);
$$;

-- An AI request is refused at 10 MB (below). Saving still works up to 11 MB, so an answer that was allowed to start is never lost.
create function private.limit_bytes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from (select distinct workspace_id from added) as a where private.saved_bytes(a.workspace_id) > 11000000) then
    raise sqlstate 'PT429' using message = 'Your chats and plans take up all of your 10 MB. Delete some old ones first.';
  end if;
  return null;
end;
$$;
create trigger limit_bytes after insert on public.messages referencing new table as added
  for each statement execute function private.limit_bytes();
create trigger limit_bytes after insert on public.plans referencing new table as added
  for each statement execute function private.limit_bytes();

-- The usage log can't be deleted by users, so it cleans itself: only the newest 5000 calls are kept, and those that wrote a plan.
create function private.trim_model_calls()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
begin
  for ws in select distinct workspace_id from added loop
    delete from public.model_calls where workspace_id = ws
      and id <= (select id from public.model_calls where workspace_id = ws order by id desc offset 5000 limit 1)
      and not exists (select 1 from public.plans where model_call_id = model_calls.id); -- a plan shows which AI wrote it
  end loop;
  return null;
end;
$$;
create trigger trim_model_calls after insert on public.model_calls referencing new table as added
  for each statement execute function private.trim_model_calls();

-- Counts requests to AI providers: at most 20 per minute and 300 per day (UTC). One row per user, so it never grows.
create table private.ai_requests (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  minute    timestamptz not null,
  in_minute int not null,
  day       date not null,
  in_day    int not null
);
alter table private.ai_requests enable row level security; -- no policies: only the function below gets in

create function public.count_ai_request(will_save boolean)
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
    raise sqlstate 'PT429' using message = 'Your chats and plans take up all of your 10 MB. Delete some old ones first.';
  end if;
end;
$$;
revoke execute on function public.count_ai_request(boolean) from public, anon;
grant execute on function public.count_ai_request(boolean) to authenticated;
