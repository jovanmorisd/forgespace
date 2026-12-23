// A real Postgres database that lives only in memory, with our real migrations. It stands in for Supabase in tests.
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";

const migrations = new URL("../supabase/migrations/", import.meta.url);

export async function createDatabase() {
  const db = new PGlite({ extensions: { vector } });
  // What Supabase brings along: its two roles, its table of users, and the function that says who is asking.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create schema extensions;
    create table auth.users (id uuid primary key, instance_id uuid, aud text, role text, email text);
    create function auth.uid() returns uuid language sql stable
      as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
    grant usage on schema public, auth, extensions to anon, authenticated;
  `);
  for (const file of readdirSync(migrations).sort()) await db.exec(readFileSync(new URL(file, migrations), "utf8"));
  return db;
}
