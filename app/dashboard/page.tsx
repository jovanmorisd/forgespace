import Link from "next/link";
import { Suspense } from "react";
import { logDbError } from "@/lib/log";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { DeleteAccountForm, DeleteProjectButton, NewProjectForm } from "./forms";

type Project = { id: string; name: string; description: string; created_at: string };

export default function Dashboard() {
  // Reading the login cookie happens per request, so this part streams in after the page frame.
  return (
    <Suspense fallback={<p className="py-20 text-zinc-500">Loading your account…</p>}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const { supabase, claims } = await requireUser();

  // RLS returns only projects in the user's own workspaces: no filter needed, and none can be forgotten.
  const { data: rows, error } = await supabase
    .from("projects")
    .select("id, name, description, created_at")
    .order("created_at", { ascending: false });
  if (error) logDbError("dashboard: list projects", error);
  const projects = rows as Project[] | null;

  // Name comes from Google. Display only: never use user_metadata to decide permissions.
  const name = (claims.user_metadata?.full_name as string | undefined) ?? claims.email;

  return (
    <div className="flex flex-col gap-10 py-12">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Welcome, {name}</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">Signed in as {claims.email}</p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="h-11 rounded-full border border-black/10 px-5 font-medium hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
          >
            Sign out
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Your projects</h2>
        {error ? (
          <p role="alert" className="text-red-600 dark:text-red-400">Couldn&apos;t load your projects. Please refresh the page.</p>
        ) : projects?.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {projects.map((project) => (
              <li key={project.id} className="flex flex-col gap-2 rounded-2xl border border-black/10 p-5 dark:border-white/15">
                <h3 className="font-semibold break-words">
                  <Link href={`/dashboard/projects/${project.id}`} className="underline underline-offset-4">{project.name}</Link>
                </h3>
                {project.description && (
                  <p className="text-sm leading-6 break-words whitespace-pre-line text-zinc-600 dark:text-zinc-400">
                    {project.description}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-2 text-sm text-zinc-500">
                  <span>Created {new Date(project.created_at).toISOString().slice(0, 10)}</span>
                  <DeleteProjectButton id={project.id} name={project.name} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-zinc-600 dark:text-zinc-400">No projects yet. Create your first one below.</p>
        )}
        <NewProjectForm />
      </section>

      <section>
        <DeleteAccountForm />
      </section>
    </div>
  );
}
