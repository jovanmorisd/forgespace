-- Data-isolation test. Paste into the Supabase SQL Editor (dev project) and click Run.
-- Creates two fake users (Alice, Bob), checks that neither can see or touch the other's data,
-- then deletes them. Last line shows "ALL ISOLATION TESTS PASSED", or the script stops with "FAIL: ...".

-- Clean up leftovers from an earlier failed run.
delete from auth.users where id in ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b');

-- 1. Two users sign up → the trigger gives each a Personal workspace.
insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'alice@test.invalid'),
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bob@test.invalid');

do $$
begin
  if (select count(*) from public.workspace_members
      where user_id in ('00000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-00000000000b')) <> 2 then
    raise exception 'FAIL: signup trigger did not create one workspace per user';
  end if;
end $$;

select set_config('test.alice_ws', (select id::text from public.workspaces where owner_id = '00000000-0000-4000-a000-00000000000a'), false);

-- 2. Act as Alice: create a project.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}', false);

insert into public.projects (workspace_id, name) values (current_setting('test.alice_ws')::uuid, 'Alice secret project');

do $$
begin
  if (select count(*) from public.projects) <> 1 then raise exception 'FAIL: Alice cannot see her own project'; end if;
end $$;

-- 3. Act as Bob: try to see, change, delete and add to Alice's data.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}', false);

do $$
declare
  n int;
begin
  if exists (select 1 from public.projects)   then raise exception 'FAIL: Bob can see Alice''s project'; end if;
  if (select count(*) from public.workspaces) <> 1 then raise exception 'FAIL: Bob sees a workspace that is not his'; end if;

  update public.projects set name = 'hacked' where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob changed Alice''s project'; end if;

  delete from public.projects where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s project'; end if;

  begin
    insert into public.projects (workspace_id, name) values (current_setting('test.alice_ws')::uuid, 'planted by Bob');
    raise exception 'FAIL: Bob added a project to Alice''s workspace';
  exception when insufficient_privilege then null;  -- blocked by RLS, as it should be
  end;

  begin
    insert into public.workspace_members (workspace_id, user_id) values (current_setting('test.alice_ws')::uuid, '00000000-0000-4000-a000-00000000000b');
    raise exception 'FAIL: Bob joined Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 4. Bob deletes his account: only his data goes.
select public.delete_my_account();

-- 5. Visitors who aren't signed in can't reach anything.
reset role;
set role anon;
do $$
begin
  begin
    perform 1 from public.projects;
    raise exception 'FAIL: signed-out visitors can read projects';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.delete_my_account();
    raise exception 'FAIL: signed-out visitors can call delete_my_account';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 6. Check results as the database owner, then clean up.
reset role;
select set_config('request.jwt.claims', '', false);

do $$
begin
  if exists (select 1 from auth.users where id = '00000000-0000-4000-a000-00000000000b') then
    raise exception 'FAIL: delete_my_account did not delete Bob';
  end if;
  if (select count(*) from public.projects where workspace_id = current_setting('test.alice_ws')::uuid) <> 1 then
    raise exception 'FAIL: Alice''s project was harmed';
  end if;
end $$;

delete from auth.users where id = '00000000-0000-4000-a000-00000000000a';

select 'ALL ISOLATION TESTS PASSED' as result;
