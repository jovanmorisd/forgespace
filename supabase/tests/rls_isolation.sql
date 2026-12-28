-- Data-isolation test. Paste into the Supabase SQL Editor (dev, then prod) and click Run.
-- Creates two fake users (Alice, Bob), checks that neither can see or touch the other's data,
-- then deletes them. Last line shows "ALL ISOLATION TESTS PASSED", or the script stops with "FAIL: ...".
-- "relation ... does not exist" means a migration hasn't been run on this project yet.

-- Clean up leftovers from an earlier failed run.
reset role;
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

-- 2. Act as Alice: create a project with an approved plan and a document, save an AI key and have a chat.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}', false);

insert into public.projects (workspace_id, name) values (current_setting('test.alice_ws')::uuid, 'Alice secret project');
insert into public.api_keys (workspace_id, provider, encrypted_key, last_four)
values (current_setting('test.alice_ws')::uuid, 'google', 'isolation-test', '');
insert into public.chats (id, workspace_id, title, model)
values ('00000000-0000-4000-a000-0000000000c1', current_setting('test.alice_ws')::uuid, 'Alice secret chat', 'test-model');
insert into public.model_calls (workspace_id, provider, model, status, total_ms)
values (current_setting('test.alice_ws')::uuid, 'google', 'isolation-test', 'ok', 1);
insert into public.messages (chat_id, workspace_id, role, content)
values ('00000000-0000-4000-a000-0000000000c1', current_setting('test.alice_ws')::uuid, 'user', 'Alice secret message');
insert into public.plans (project_id, workspace_id, content)
select id, workspace_id, '{"milestones":[{"title":"First","tasks":[{"title":"Alice secret task"}]}]}' from public.projects;
select set_config('test.alice_project', (select id::text from public.projects), false);
select set_config('test.alice_plan', (select id::text from public.plans), false);
select public.approve_plan(current_setting('test.alice_plan')::bigint);
select set_config('test.alice_doc', public.add_document(current_setting('test.alice_project')::uuid, 'Alice secret.pdf', 1,
  (select id from public.api_keys), 'test-model', '[{"page":1,"content":"Alice secret text"},{"page":1,"content":"more"}]')::text, false);
select set_config('test.alice_piece', (select min(id)::text from public.document_chunks), false);

do $$
begin
  if (select count(*) from public.projects) <> 1 then raise exception 'FAIL: Alice cannot see her own project'; end if;
  if (select count(*) from public.api_keys) <> 1 then raise exception 'FAIL: Alice cannot see her own key'; end if;
  if (select count(*) from public.messages) <> 1 then raise exception 'FAIL: Alice cannot see her own message'; end if;
  if (select count(*) from public.model_calls) <> 1 then raise exception 'FAIL: Alice cannot see her own usage'; end if;
  if (select count(*) from public.plans) <> 1 then raise exception 'FAIL: Alice cannot see her own plan'; end if;
  if (select count(*) from public.tasks) <> 1 then raise exception 'FAIL: approving a plan did not fill the board'; end if;

  if (select count(*) from public.documents) <> 1 or (select count(*) from public.document_chunks) <> 2 then
    raise exception 'FAIL: Alice cannot see her own document';
  end if;

  -- Indexing: one piece done, one to go.
  if public.save_embeddings(current_setting('test.alice_doc')::uuid,
       format('[{"id":%s,"embedding":[1,2,3]}]', current_setting('test.alice_piece'))::jsonb) <> 1 then
    raise exception 'FAIL: indexing does not count what is left';
  end if;
  if (select string_agg(name || ' ' || page || ' ' || content, ',') from public.search_documents(current_setting('test.alice_project')::uuid, 'test-model', '[1,2,3]'))
     is distinct from 'Alice secret.pdf 1 Alice secret text' then
    raise exception 'FAIL: Alice cannot search her own document';
  end if;

  -- Progress stays when a plan is approved again.
  update public.tasks set status = 'done';
  perform public.approve_plan(current_setting('test.alice_plan')::bigint);
  if (select string_agg(status, ',') from public.tasks) <> 'done' then raise exception 'FAIL: approving again lost progress'; end if;

  -- A repo is "owner/name" on GitHub and nothing else, and it's in a project only once.
  insert into public.project_repos (project_id, workspace_id, repo)
  values (current_setting('test.alice_project')::uuid, current_setting('test.alice_ws')::uuid, 'alice/secret.app');
  begin
    insert into public.project_repos (project_id, workspace_id, repo)
    values (current_setting('test.alice_project')::uuid, current_setting('test.alice_ws')::uuid, 'alice/..');
    raise exception 'FAIL: anything can be saved as a repo';
  exception when check_violation then null;
  end;
  begin
    insert into public.project_repos (project_id, workspace_id, repo)
    values (current_setting('test.alice_project')::uuid, current_setting('test.alice_ws')::uuid, 'Alice/Secret.App');
    raise exception 'FAIL: the same repo can be in a project twice';
  exception when unique_violation then null;
  end;

  -- The limits count.
  begin
    insert into public.projects (workspace_id, name) select current_setting('test.alice_ws')::uuid, 'x' from generate_series(1, 50);
    raise exception 'FAIL: there is no limit on projects';
  exception when sqlstate 'PT429' then null;
  end;
  begin
    for i in 1..21 loop perform public.count_ai_request(true); end loop;
    raise exception 'FAIL: there is no limit on AI requests';
  exception when sqlstate 'PT429' then null;
  end;
  begin
    perform 1 from private.ai_requests;
    raise exception 'FAIL: users can reach the request counter';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.document_chunks (document_id, workspace_id, page, content)
    select current_setting('test.alice_doc')::uuid, current_setting('test.alice_ws')::uuid, 1, 'x' from generate_series(1, 3000);
    raise exception 'FAIL: there is no limit on pieces of documents';
  exception when sqlstate 'PT429' then null;
  end;
  begin
    -- 1500 tasks are allowed, but not with 12 MB of text. Random, or Postgres would squeeze it into almost nothing.
    insert into public.tasks (project_id, workspace_id, step, title, detail, size)
    select id, workspace_id, '', 'x', (select string_agg(chr(65536 + (random() * 60000)::int), '') from generate_series(1, 2000)), 'small'
    from public.projects, generate_series(1, 1500);
    raise exception 'FAIL: tasks do not count toward the 10 MB';
  exception when sqlstate 'PT429' then null;
  end;

  -- History can't be rewritten, not even by its owner.
  begin
    update public.messages set content = 'rewritten';
    raise exception 'FAIL: messages can be rewritten';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.model_calls;
    raise exception 'FAIL: the usage log can be erased';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.plans set content = '{}';
    raise exception 'FAIL: a plan can be overwritten';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.tasks set title = 'rewritten';
    raise exception 'FAIL: more than the status of a task can be changed';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.document_chunks set content = 'rewritten';
    raise exception 'FAIL: the text of a document can be rewritten';
  exception when insufficient_privilege then null;
  end;

  -- Even the owner can't re-point a saved key at another server (that would send the key there).
  begin
    update public.api_keys set provider = 'openai-compatible', base_url = 'https://attacker.invalid/v1';
    raise exception 'FAIL: a saved key can be pointed at another server';
  exception when insufficient_privilege then null;  -- blocked, as it should be
  end;
end $$;

-- 3. Act as Bob: try to see, change, delete and add to Alice's data.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}', false);

do $$
declare
  n int;
begin
  if exists (select 1 from public.projects)   then raise exception 'FAIL: Bob can see Alice''s project'; end if;
  if exists (select 1 from public.api_keys)   then raise exception 'FAIL: Bob can see Alice''s key'; end if;
  if exists (select 1 from public.chats)      then raise exception 'FAIL: Bob can see Alice''s chat'; end if;
  if exists (select 1 from public.messages)   then raise exception 'FAIL: Bob can see Alice''s message'; end if;
  if exists (select 1 from public.model_calls) then raise exception 'FAIL: Bob can see Alice''s usage'; end if;
  if exists (select 1 from public.plans)      then raise exception 'FAIL: Bob can see Alice''s plan'; end if;
  if exists (select 1 from public.tasks)      then raise exception 'FAIL: Bob can see Alice''s task'; end if;
  if exists (select 1 from public.documents)  then raise exception 'FAIL: Bob can see Alice''s document'; end if;
  if exists (select 1 from public.document_chunks) then raise exception 'FAIL: Bob can read Alice''s document'; end if;
  if exists (select 1 from public.project_repos) then raise exception 'FAIL: Bob can see Alice''s repo'; end if;
  if (select count(*) from public.workspaces) <> 1 then raise exception 'FAIL: Bob sees a workspace that is not his'; end if;

  update public.projects set name = 'hacked' where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob changed Alice''s project'; end if;

  delete from public.projects where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s project'; end if;

  delete from public.api_keys where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s key'; end if;

  update public.chats set model = 'hacked' where id = '00000000-0000-4000-a000-0000000000c1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob changed Alice''s chat'; end if;

  delete from public.chats where id = '00000000-0000-4000-a000-0000000000c1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s chat'; end if;

  delete from public.plans where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s plan'; end if;

  update public.tasks set status = 'todo' where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob moved Alice''s task'; end if;

  delete from public.tasks where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s task'; end if;

  delete from public.project_repos where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob removed Alice''s repo'; end if;

  delete from public.documents where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob deleted Alice''s document'; end if;

  update public.document_chunks set embedding = '[9]' where workspace_id = current_setting('test.alice_ws')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: Bob changed the index of Alice''s document'; end if;

  perform public.save_embeddings(current_setting('test.alice_doc')::uuid,
    format('[{"id":%s,"embedding":[9,9,9]}]', current_setting('test.alice_piece')::bigint + 1)::jsonb); -- checked in step 6

  if exists (select 1 from public.search_documents(current_setting('test.alice_project')::uuid, 'test-model', '[1,2,3]')) then
    raise exception 'FAIL: Bob can search Alice''s documents';
  end if;

  begin
    perform public.add_document(current_setting('test.alice_project')::uuid, 'x', 1, null, 'x', '[{"page":1,"content":"planted by Bob"}]');
    raise exception 'FAIL: Bob added a document to Alice''s project';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    perform public.approve_plan(current_setting('test.alice_plan')::bigint);
    raise exception 'FAIL: Bob approved Alice''s plan';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  begin
    insert into public.projects (workspace_id, name) values (current_setting('test.alice_ws')::uuid, 'planted by Bob');
    raise exception 'FAIL: Bob added a project to Alice''s workspace';
  exception when insufficient_privilege then null;  -- blocked by RLS, as it should be
  end;

  begin
    insert into public.project_repos (project_id, workspace_id, repo)
    values (current_setting('test.alice_project')::uuid, current_setting('test.alice_ws')::uuid, 'bob/planted');
    raise exception 'FAIL: Bob added a repo to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.project_repos (project_id, workspace_id, repo)
    select current_setting('test.alice_project')::uuid, id, 'bob/planted' from public.workspaces;
    raise exception 'FAIL: Bob attached a repo to Alice''s project';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.api_keys (workspace_id, provider, encrypted_key, last_four)
    values (current_setting('test.alice_ws')::uuid, 'google', 'planted by Bob', '');
    raise exception 'FAIL: Bob added a key to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.chats (id, workspace_id, title, model)
    values (gen_random_uuid(), current_setting('test.alice_ws')::uuid, 'planted by Bob', 'x');
    raise exception 'FAIL: Bob added a chat to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.chats (id, workspace_id, project_id, title, model)
    select gen_random_uuid(), workspace_id, current_setting('test.alice_project')::uuid, 'planted by Bob', 'x' from public.workspace_members;
    raise exception 'FAIL: Bob attached a chat to Alice''s project';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.messages (chat_id, workspace_id, role, content)
    values ('00000000-0000-4000-a000-0000000000c1', current_setting('test.alice_ws')::uuid, 'assistant', 'planted by Bob');
    raise exception 'FAIL: Bob wrote into Alice''s chat';
  exception when insufficient_privilege then null;
  end;

  -- Same trick, but Bob claims the message belongs to his own workspace.
  begin
    insert into public.messages (chat_id, workspace_id, role, content)
    select '00000000-0000-4000-a000-0000000000c1', workspace_id, 'assistant', 'planted by Bob' from public.workspace_members;
    raise exception 'FAIL: Bob attached a message to Alice''s chat';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.plans (project_id, workspace_id, content)
    values (current_setting('test.alice_project')::uuid, current_setting('test.alice_ws')::uuid, '{}');
    raise exception 'FAIL: Bob added a plan to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.plans (project_id, workspace_id, content)
    select current_setting('test.alice_project')::uuid, workspace_id, '{}' from public.workspace_members;
    raise exception 'FAIL: Bob attached a plan to Alice''s project';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.tasks (project_id, workspace_id, step, title, detail, size)
    values (current_setting('test.alice_project')::uuid, current_setting('test.alice_ws')::uuid, '', 'planted by Bob', '', 'small');
    raise exception 'FAIL: Bob added a task to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.tasks (project_id, workspace_id, step, title, detail, size)
    select current_setting('test.alice_project')::uuid, workspace_id, '', 'planted by Bob', '', 'small' from public.workspace_members;
    raise exception 'FAIL: Bob attached a task to Alice''s project';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.documents (project_id, workspace_id, name, pages, pieces, model)
    values (current_setting('test.alice_project')::uuid, current_setting('test.alice_ws')::uuid, 'planted by Bob', 1, 1, 'x');
    raise exception 'FAIL: Bob added a document to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.documents (project_id, workspace_id, name, pages, pieces, model)
    select current_setting('test.alice_project')::uuid, workspace_id, 'planted by Bob', 1, 1, 'x' from public.workspace_members;
    raise exception 'FAIL: Bob attached a document to Alice''s project';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.document_chunks (document_id, workspace_id, page, content)
    values (current_setting('test.alice_doc')::uuid, current_setting('test.alice_ws')::uuid, 1, 'planted by Bob');
    raise exception 'FAIL: Bob added text to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.document_chunks (document_id, workspace_id, page, content)
    select current_setting('test.alice_doc')::uuid, workspace_id, 1, 'planted by Bob' from public.workspace_members;
    raise exception 'FAIL: Bob attached text to Alice''s document';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.model_calls (workspace_id, provider, model, status, total_ms)
    values (current_setting('test.alice_ws')::uuid, 'google', 'planted by Bob', 'ok', 1);
    raise exception 'FAIL: Bob added usage to Alice''s workspace';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.workspace_members (workspace_id, user_id) values (current_setting('test.alice_ws')::uuid, '00000000-0000-4000-a000-00000000000b');
    raise exception 'FAIL: Bob joined Alice''s workspace';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 4. Bob saves a key, has a chat, makes a plan and adds a document of his own, then deletes his account: only his data goes.
insert into public.api_keys (workspace_id, provider, encrypted_key, last_four)
select workspace_id, 'openai', 'isolation-test', '' from public.workspace_members;
insert into public.chats (id, workspace_id, title, model)
select '00000000-0000-4000-a000-0000000000c2', workspace_id, 'Bob chat', 'test-model' from public.workspace_members;
insert into public.messages (chat_id, workspace_id, role, content)
select '00000000-0000-4000-a000-0000000000c2', workspace_id, 'user', 'Bob message' from public.workspace_members;
insert into public.model_calls (workspace_id, provider, model, status, total_ms)
select workspace_id, 'openai', 'isolation-test', 'ok', 1 from public.workspace_members;
insert into public.projects (workspace_id, name) select workspace_id, 'Bob project' from public.workspace_members;
insert into public.plans (project_id, workspace_id, notes, content)
select id, workspace_id, 'isolation-test', '{}' from public.projects;
insert into public.tasks (project_id, workspace_id, step, title, detail, size)
select id, workspace_id, 'isolation-test', 'Bob task', '', 'small' from public.projects;
select public.add_document(id, 'isolation-test', 1, null, 'x', '[{"page":1,"content":"isolation-test"}]') from public.projects;
select public.count_ai_request(false);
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
    perform 1 from public.project_repos;
    raise exception 'FAIL: signed-out visitors can see repos';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.api_keys;
    raise exception 'FAIL: signed-out visitors can read keys';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.chats;
    raise exception 'FAIL: signed-out visitors can read chats';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.messages;
    raise exception 'FAIL: signed-out visitors can read messages';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.model_calls;
    raise exception 'FAIL: signed-out visitors can read usage';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.plans;
    raise exception 'FAIL: signed-out visitors can read plans';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.tasks;
    raise exception 'FAIL: signed-out visitors can read tasks';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.documents;
    raise exception 'FAIL: signed-out visitors can see documents';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.document_chunks;
    raise exception 'FAIL: signed-out visitors can read documents';
  exception when insufficient_privilege then null;
  end;
  if has_function_privilege('public.add_document(uuid,text,int,uuid,text,jsonb)', 'execute') then raise exception 'FAIL: signed-out visitors can call add_document'; end if;
  if has_function_privilege('public.save_embeddings(uuid,jsonb)', 'execute') then raise exception 'FAIL: signed-out visitors can call save_embeddings'; end if;
  if has_function_privilege('public.search_documents(uuid,text,extensions.halfvec)', 'execute') then raise exception 'FAIL: signed-out visitors can call search_documents'; end if;
  if has_function_privilege('public.approve_plan(bigint)', 'execute') then raise exception 'FAIL: signed-out visitors can call approve_plan'; end if;
  if has_function_privilege('public.count_ai_request(boolean)', 'execute') then raise exception 'FAIL: signed-out visitors can call count_ai_request'; end if;
  begin
    perform public.delete_my_account();
    raise exception 'FAIL: signed-out visitors can call delete_my_account';
  exception when insufficient_privilege then null;
  end;
end $$;

-- The website may keep the database awake without anyone being signed in.
select public.keep_awake();

-- 6. Check results as the database owner, then clean up.
reset role;
select set_config('request.jwt.claims', '', false);

do $$
begin
  -- Two checks for later: they catch a new table without a lock, and a rewritten limit that forgot its waiting line.
  if exists (select 1 from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity) then
    raise exception 'FAIL: a table has no Row-Level Security';
  end if;
  if (select count(*) from pg_proc where pronamespace = 'private'::regnamespace and proname in ('limit_rows', 'limit_bytes')
      and prosrc like '%pg_advisory_xact_lock%') <> 2 then
    raise exception 'FAIL: adding many things at the same moment gets past the limits';
  end if;

  if exists (select 1 from auth.users where id = '00000000-0000-4000-a000-00000000000b') then
    raise exception 'FAIL: delete_my_account did not delete Bob';
  end if;
  if (select count(*) from public.projects where workspace_id = current_setting('test.alice_ws')::uuid) <> 1 then
    raise exception 'FAIL: Alice''s project was harmed';
  end if;
  if (select count(*) from public.api_keys where encrypted_key = 'isolation-test') <> 1 then
    raise exception 'FAIL: deleting Bob''s account should remove his key and keep Alice''s';
  end if;
  if (select count(*) from public.messages
      where chat_id in ('00000000-0000-4000-a000-0000000000c1', '00000000-0000-4000-a000-0000000000c2')) <> 1 then
    raise exception 'FAIL: deleting Bob''s account should remove his messages and keep Alice''s';
  end if;
  if (select count(*) from public.model_calls where model = 'isolation-test') <> 1 then
    raise exception 'FAIL: deleting Bob''s account should remove his usage and keep Alice''s';
  end if;
  if exists (select 1 from public.plans where notes = 'isolation-test') then
    raise exception 'FAIL: deleting Bob''s account should remove his plans';
  end if;
  if (select count(*) from public.plans where workspace_id = current_setting('test.alice_ws')::uuid) <> 1 then
    raise exception 'FAIL: Alice''s plan was harmed';
  end if;
  if exists (select 1 from public.tasks where step = 'isolation-test')
     or exists (select 1 from private.ai_requests where user_id = '00000000-0000-4000-a000-00000000000b') then
    raise exception 'FAIL: deleting Bob''s account should remove his tasks and request count';
  end if;
  if (select string_agg(status, ',') from public.tasks where workspace_id = current_setting('test.alice_ws')::uuid) <> 'done' then
    raise exception 'FAIL: Alice''s task was harmed';
  end if;
  if exists (select 1 from public.documents where name = 'isolation-test')
     or exists (select 1 from public.document_chunks where content = 'isolation-test') then
    raise exception 'FAIL: deleting Bob''s account should remove his documents and their text';
  end if;
  if (select string_agg(coalesce(embedding::text, 'waiting'), ' ' order by id) from public.document_chunks
      where workspace_id = current_setting('test.alice_ws')::uuid) <> '[1,2,3] waiting' then
    raise exception 'FAIL: Alice''s document was harmed';
  end if;
end $$;

delete from auth.users where id = '00000000-0000-4000-a000-00000000000a';

select 'ALL ISOLATION TESTS PASSED' as result;
