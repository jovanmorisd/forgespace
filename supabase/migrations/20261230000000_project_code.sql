-- Phase 15: a project can point at its code on GitHub.
-- Run once per Supabase project (dev AND prod) in the SQL Editor, before the new pages go live.

-- Only "owner/name" of a public project. The code itself is never stored: the browser reads it from GitHub.
-- The rules of the projects table (who may see and change which row) also cover this column.
alter table public.projects add column repo text
  check (repo ~ '^[A-Za-z0-9_-]{1,100}/[A-Za-z0-9_.-]{1,100}$' and repo !~ '/\.{1,2}$');
